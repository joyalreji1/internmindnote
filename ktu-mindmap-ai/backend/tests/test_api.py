import io
from fastapi.testclient import TestClient
from app.main import app


def test_full_auth_onboarding_rag_and_pyq_workflow():
    with TestClient(app) as client:
        # 1. Health & seed check
        h = client.get("/api/health")
        assert h.status_code == 200
        assert h.json()["status"] == "ok"

        # 2. Register new student
        reg = client.post(
            "/api/auth/register",
            json={
                "full_name": "Aravind Nair",
                "email": "aravind.test@ktu.local",
                "password": "Password123",
            },
        )
        assert reg.status_code == 201
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 3. Fetch catalog options & complete onboarding for IT S5
        opts = client.get("/api/catalog/options", params={"scheme_code": "KTU_2024", "branch_code": "IT", "semester_code": "S5"})
        assert opts.status_code == 200
        subjects = opts.json()["subjects"]
        assert len(subjects) >= 1
        target_subj = subjects[0]["id"]

        onb = client.put(
            "/api/onboarding",
            headers=headers,
            json={
                "scheme_code": "KTU_2024",
                "branch_code": "IT",
                "semester_code": "S5",
                "selected_subject_ids": [target_subj],
            },
        )
        assert onb.status_code == 200
        assert onb.json()["profile"]["onboarding_completed"] is True

        # 4. Dashboard & Exam Heatmap
        dash = client.get("/api/dashboard", headers=headers)
        assert dash.status_code == 200
        assert dash.json()["stats"]["total_subjects"] >= 1
        assert len(dash.json()["heatmap"]) >= 1

        # 5. Subject Workspace, Notes Generation (3 modes) & Citations
        ws = client.get(f"/api/subjects/{target_subj}", headers=headers)
        assert ws.status_code == 200
        topic_id = ws.json()["modules"][0]["topics"][0]["id"]

        for mode in ("QUICK_REVISION", "BEGINNER_FRIENDLY", "EXAM_READY"):
            gen = client.post(
                "/api/notes/generate",
                headers=headers,
                json={"topic_id": topic_id, "mode": mode, "force_regenerate": True},
            )
            assert gen.status_code == 200
            assert gen.json()["mode"] == mode
            assert len(gen.json()["citations"]) >= 1

        # 6. PYQ Analysis & Important-Topic Ranking
        pyq = client.get(f"/api/subjects/{target_subj}/pyq-analysis")
        assert pyq.status_code == 200
        assert len(pyq.json()["included_papers"]) >= 1

        ranking = client.get(f"/api/subjects/{target_subj}/important-topics")
        assert ranking.status_code == 200
        assert ranking.json()[0]["category"] in ("Very Important", "Important", "Additional")

        # 7. Grounded AI Assistant
        chat = client.post(
            "/api/assistant/chat",
            headers=headers,
            json={"subject_id": target_subj, "question": "Explain CIDR subnetting and longest prefix match"},
        )
        assert chat.status_code == 200
        assert chat.json()["grounded"] is True
        assert len(chat.json()["citations"]) >= 1

        # Out-of-scope query must clearly disclose missing sources
        oov = client.post(
            "/api/assistant/chat",
            headers=headers,
            json={"subject_id": target_subj, "question": "quantum chromodynamics quark confinement"},
        )
        assert oov.status_code == 200
        assert oov.json()["grounded"] is False

        # 8. Admin login & PDF upload failure check on non-PDF/empty PDF
        adm = client.post("/api/auth/login", json={"email": "admin@ktumindmap.local", "password": "Admin@1234"})
        assert adm.status_code == 200
        adm_headers = {"Authorization": f"Bearer {adm.json()['access_token']}"}
        ov = client.get("/api/admin/overview", headers=adm_headers)
        assert ov.status_code == 200

        bad_pdf = client.post(
            "/api/admin/upload/notes",
            headers=adm_headers,
            data={"subject_id": str(target_subj), "title": "Invalid Test File"},
            files={"file": ("invalid.pdf", io.BytesIO(b"not a valid pdf"), "application/pdf")},
        )
        assert bad_pdf.status_code == 201
        assert bad_pdf.json()["status"] == "Failed"
