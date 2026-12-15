import json
from sqlalchemy.orm import Session
from ..auth import hash_password
from ..models import (
    Branch,
    DocumentChunk,
    ExtractedQuestion,
    Module,
    PyqPaper,
    Scheme,
    Semester,
    StudentProfile,
    StudyMaterialPdf,
    Subject,
    SyllabusDocument,
    Topic,
    User,
    YoutubeChannel,
    YoutubeVideo,
)
from .processing_service import recompute_subject_analytics
from .rag_service import generate_topic_note


def seed_initial_data(db: Session) -> None:
    if db.query(Scheme).count() == 0:
        db.add_all(
            [
                Scheme(code="KTU_2024", name="KTU 2024 Scheme", description="2024 Curriculum Admission Batch"),
                Scheme(code="KTU_2019", name="KTU 2019 Scheme", description="2019 Curriculum Admission Batch"),
            ]
        )

    if db.query(Branch).count() == 0:
        db.add_all(
            [
                Branch(code="CSE", name="Computer Science & Engineering"),
                Branch(code="IT", name="Information Technology"),
                Branch(code="ECE", name="Electronics & Communication Engineering"),
                Branch(code="EEE", name="Electrical & Electronics Engineering"),
                Branch(code="ME", name="Mechanical Engineering"),
                Branch(code="CE", name="Civil Engineering"),
            ]
        )

    if db.query(Semester).count() == 0:
        for i in range(1, 9):
            db.add(Semester(code=f"S{i}", title=f"Semester {i}"))

    db.commit()

    if db.query(User).count() == 0:
        admin_user = User(
            full_name="KTU Content Administrator",
            email="admin@ktumindmap.local",
            password_hash=hash_password("Admin@1234"),
            role="ADMIN",
        )
        student_user = User(
            full_name="Meera Krishnan",
            email="student@ktumindmap.local",
            password_hash=hash_password("Student@1234"),
            role="STUDENT",
        )
        db.add_all([admin_user, student_user])
        db.commit()
        db.refresh(student_user)

        db.add(
            StudentProfile(
                user_id=student_user.id,
                scheme_code="KTU_2024",
                branch_code="IT",
                semester_code="S5",
                selected_subject_ids_json="[]",
                onboarding_completed=False,
            )
        )
        db.commit()

    if db.query(Subject).count() > 0:
        return

    # Original Sample Curriculum Subjects (completely independent of any prompt examples)
    it_net = Subject(
        scheme_code="KTU_2024",
        branch_code="IT",
        semester_code="S5",
        course_code="ITT301",
        title="Computer Networks & Distributed Protocols (Sample)",
        credits=4,
        category="Core Theory",
        is_sample_data=True,
    )
    it_cloud = Subject(
        scheme_code="KTU_2024",
        branch_code="IT",
        semester_code="S5",
        course_code="ITT303",
        title="Cloud Architecture & Container Systems (Sample)",
        credits=4,
        category="Core Theory",
        is_sample_data=True,
    )
    cse_os = Subject(
        scheme_code="KTU_2024",
        branch_code="CSE",
        semester_code="S4",
        course_code="CST202",
        title="Operating Systems & Kernel Design (Sample)",
        credits=4,
        category="Core Theory",
        is_sample_data=True,
    )
    ece_lic = Subject(
        scheme_code="KTU_2024",
        branch_code="ECE",
        semester_code="S4",
        course_code="ECT204",
        title="Linear Integrated Circuits & Analog Design (Sample)",
        credits=4,
        category="Core Theory",
        is_sample_data=True,
    )
    db.add_all([it_net, it_cloud, cse_os, ece_lic])
    db.commit()

    # Modules & Topics for ITT301 (IT S5)
    m1 = Module(
        subject_id=it_net.id,
        module_number=1,
        title="Network Layer Architecture & IP Routing",
        syllabus_summary="IPv4/IPv6 addressing, CIDR subnetting, distance-vector vs link-state routing.",
        hours=9,
    )
    m2 = Module(
        subject_id=it_net.id,
        module_number=2,
        title="Transport Layer Congestion Control",
        syllabus_summary="UDP vs TCP headers, 3-way handshake, AIMD congestion window, flow control.",
        hours=9,
    )
    m4 = Module(
        subject_id=it_net.id,
        module_number=4,
        title="Application Protocols & TLS Security",
        syllabus_summary="DNS hierarchical resolution, HTTP/2 multiplexing, TLS handshake fundamentals.",
        hours=8,
    )
    db.add_all([m1, m2, m4])
    db.commit()

    t1 = Topic(module_id=m1.id, title="CIDR Subnetting & Route Aggregation", syllabus_keywords="CIDR, subnet mask, longest prefix match, routing table", order_index=1, is_sample_data=True)
    t2 = Topic(module_id=m1.id, title="Link-State vs Distance-Vector Routing", syllabus_keywords="OSPF, RIP, Dijkstra, Bellman-Ford, count to infinity", order_index=2, is_sample_data=True)
    t3 = Topic(module_id=m2.id, title="TCP Congestion Window & AIMD", syllabus_keywords="slow start, congestion avoidance, AIMD, cwnd, threshold", order_index=1, is_sample_data=True)
    t4 = Topic(module_id=m2.id, title="Sliding Window Flow Control", syllabus_keywords="rwnd, Go-Back-N, Selective Repeat, acknowledgements", order_index=2, is_sample_data=True)
    t5 = Topic(module_id=m4.id, title="DNS Iterative vs Recursive Resolution", syllabus_keywords="DNS, root server, TLD, authoritative record, caching", order_index=1, is_sample_data=True)
    db.add_all([t1, t2, t3, t4, t5])
    db.commit()

    # Modules & Topics for CSE S4 Operating Systems
    os_m1 = Module(subject_id=cse_os.id, module_number=1, title="Process Scheduling & Synchronization", syllabus_summary="CPU scheduling algorithms, mutexes, semaphores, deadlock avoidance.", hours=10)
    os_m2 = Module(subject_id=cse_os.id, module_number=2, title="Virtual Memory & Page Replacement", syllabus_summary="Paging, TLB hit ratios, LRU vs Optimal page replacement, thrashing.", hours=9)
    db.add_all([os_m1, os_m2])
    db.commit()

    os_t1 = Topic(module_id=os_m1.id, title="Banker's Deadlock Avoidance Algorithm", syllabus_keywords="safe sequence, allocation matrix, need matrix, deadlock", order_index=1, is_sample_data=True)
    os_t2 = Topic(module_id=os_m2.id, title="Paging, TLB & Effective Access Time", syllabus_keywords="page table, TLB, EAT, frame allocation", order_index=1, is_sample_data=True)
    db.add_all([os_t1, os_t2])
    db.commit()

    # Modules & Topics for ECE S4 Linear ICs
    lic_m1 = Module(subject_id=ece_lic.id, module_number=1, title="Operational Amplifier Characteristics & Feedback", syllabus_summary="Ideal op-amp, CMRR, slew rate, inverting & non-inverting stages.", hours=9)
    db.add(lic_m1)
    db.commit()
    lic_t1 = Topic(module_id=lic_m1.id, title="Op-Amp Slew Rate & CMRR Analysis", syllabus_keywords="slew rate, CMRR, differential gain, common mode rejection", order_index=1, is_sample_data=True)
    db.add(lic_t1)
    db.commit()

    # Sample Syllabus, Notes PDF & Chunks
    syl_doc = SyllabusDocument(
        subject_id=it_net.id,
        title="ITT301 Sample Syllabus Outline",
        file_name="sample_itt301_syllabus.pdf",
        file_path="sample://syllabus/itt301",
        page_count=4,
        processing_status="Completed",
        processing_note="Sample dataset syllabus pre-indexed for demonstration.",
        is_sample_data=True,
    )
    notes_doc = StudyMaterialPdf(
        subject_id=it_net.id,
        module_id=m1.id,
        title="Sample Module Notes — Routing & Congestion",
        file_name="sample_networking_notes.pdf",
        file_path="sample://notes/itt301",
        page_count=12,
        processing_status="Completed",
        processing_note="Sample indexed study material.",
        is_sample_data=True,
    )
    db.add_all([syl_doc, notes_doc])
    db.commit()

    chunks = [
        DocumentChunk(
            subject_id=it_net.id,
            module_id=m1.id,
            source_type="STUDY_PDF",
            source_id=notes_doc.id,
            source_title=notes_doc.title,
            citation_ref="Page 2",
            content="CIDR (Classless Inter-Domain Routing) eliminates fixed class boundaries using variable-length subnet masks written as prefix /n. Routers apply Longest Prefix Match across forwarding table entries to minimize routing table size via route aggregation.",
        ),
        DocumentChunk(
            subject_id=it_net.id,
            module_id=m1.id,
            source_type="STUDY_PDF",
            source_id=notes_doc.id,
            source_title=notes_doc.title,
            citation_ref="Page 5",
            content="Link-State routing protocols such as OSPF flood Link-State Advertisements so every router builds an identical topology graph and executes Dijkstra shortest-path first. Distance-Vector protocols like RIP exchange neighbor hop vectors using Bellman-Ford and suffer from slow convergence and count-to-infinity.",
        ),
        DocumentChunk(
            subject_id=it_net.id,
            module_id=m2.id,
            source_type="STUDY_PDF",
            source_id=notes_doc.id,
            source_title=notes_doc.title,
            citation_ref="Page 8",
            content="TCP Congestion Control maintains a congestion window (cwnd). During Slow Start, cwnd doubles every RTT until reaching ssthresh. In Congestion Avoidance, AIMD (Additive Increase Multiplicative Decrease) grows cwnd linearly by 1 MSS per RTT and halves ssthresh upon triple duplicate ACK or resets cwnd to 1 MSS upon timeout.",
        ),
        DocumentChunk(
            subject_id=it_net.id,
            module_id=m4.id,
            source_type="SYLLABUS",
            source_id=syl_doc.id,
            source_title=syl_doc.title,
            citation_ref="Page 4",
            content="DNS translates human-readable domain names into IP addresses. In recursive queries, the local resolver performs iterative lookups across Root, Top-Level Domain (TLD), and Authoritative name servers, caching responses according to TTL.",
        ),
        DocumentChunk(
            subject_id=cse_os.id,
            module_id=os_m1.id,
            source_type="SYLLABUS",
            source_id=syl_doc.id,
            source_title="Sample OS Syllabus",
            citation_ref="Page 2",
            content="Banker's Algorithm tests resource allocation requests for deadlock safety by computing Need = Max - Allocation and finding a safe execution sequence where every process can finish.",
        ),
        DocumentChunk(
            subject_id=ece_lic.id,
            module_id=lic_m1.id,
            source_type="SYLLABUS",
            source_id=syl_doc.id,
            source_title="Sample LIC Syllabus",
            citation_ref="Page 1",
            content="Slew rate defines the maximum rate of output voltage change per microsecond (dV/dt) of an operational amplifier, while CMRR measures differential gain divided by common-mode gain in decibels.",
        ),
    ]
    db.add_all(chunks)

    # Sample YouTube Channel & Lecture Video
    ch = YoutubeChannel(
        name="Engineering Systems OpenCourse (Sample)",
        channel_url="https://www.youtube.com/@EngineeringOpenCourseSample",
        branch_code="IT",
        description="Sample curated educational channel entry.",
    )
    db.add(ch)
    db.commit()

    vid1 = YoutubeVideo(
        subject_id=it_net.id,
        module_id=m2.id,
        channel_id=ch.id,
        title="TCP Congestion Control & Slow Start Visualized (Sample)",
        video_url="https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        video_id="dQw4w9WgXcQ",
        duration_label="18:40",
        transcript_status="USER_PROVIDED",
        transcript_text="Slow start doubles congestion window cwnd exponentially until ssthresh, then AIMD adds one MSS per RTT while halving on loss.",
        timestamps_json=json.dumps([
            {"time": "01:15", "label": "Congestion Window (cwnd) Basics"},
            {"time": "06:40", "label": "Slow Start vs Congestion Avoidance"},
            {"time": "12:10", "label": "Fast Retransmit on Triple Duplicate ACK"},
        ]),
        concepts_json=json.dumps(["Slow Start", "AIMD", "ssthresh", "Triple Duplicate ACK"]),
        processing_status="Completed",
        is_sample_data=True,
    )
    db.add(vid1)
    db.commit()

    # Sample PYQ Papers & Questions (completely original years/topics)
    p1 = PyqPaper(
        subject_id=it_net.id,
        title="KTU Sample Exam Paper — Cohort A",
        exam_year=2021,
        exam_session="Nov",
        file_name="sample_itt301_2021.pdf",
        file_path="sample://pyq/2021",
        processing_status="Completed",
        processing_note="Sample PYQ dataset",
        is_sample_data=True,
    )
    p2 = PyqPaper(
        subject_id=it_net.id,
        title="KTU Sample Exam Paper — Cohort B",
        exam_year=2023,
        exam_session="May",
        file_name="sample_itt301_2023.pdf",
        file_path="sample://pyq/2023",
        processing_status="Completed",
        processing_note="Sample PYQ dataset",
        is_sample_data=True,
    )
    p3 = PyqPaper(
        subject_id=it_net.id,
        title="KTU Sample Exam Paper — Cohort C",
        exam_year=2024,
        exam_session="Nov",
        file_name="sample_itt301_2024.pdf",
        file_path="sample://pyq/2024",
        processing_status="Completed",
        processing_note="Sample PYQ dataset",
        is_sample_data=True,
    )
    db.add_all([p1, p2, p3])
    db.commit()

    sample_qs = [
        ExtractedQuestion(paper_id=p1.id, subject_id=it_net.id, module_id=m2.id, topic_id=t3.id, question_text="Explain TCP Slow Start and AIMD congestion avoidance with a neat cwnd graph.", marks=10, part_label="Part B", repeat_group="TCP Congestion Control", exam_year=2021),
        ExtractedQuestion(paper_id=p2.id, subject_id=it_net.id, module_id=m2.id, topic_id=t3.id, question_text="Compare how TCP adjusts cwnd on timeout versus triple duplicate acknowledgements.", marks=7, part_label="Part B", repeat_group="TCP Congestion Control", exam_year=2023),
        ExtractedQuestion(paper_id=p3.id, subject_id=it_net.id, module_id=m2.id, topic_id=t3.id, question_text="Derive throughput behavior during AIMD congestion window growth phases.", marks=10, part_label="Part B", repeat_group="TCP Congestion Control", exam_year=2024),
        ExtractedQuestion(paper_id=p1.id, subject_id=it_net.id, module_id=m1.id, topic_id=t2.id, question_text="Compare Link-State (OSPF) and Distance-Vector (RIP) routing convergence behavior.", marks=7, part_label="Part B", repeat_group="Routing Algorithms", exam_year=2021),
        ExtractedQuestion(paper_id=p3.id, subject_id=it_net.id, module_id=m1.id, topic_id=t2.id, question_text="Explain count-to-infinity problem in distance-vector routing and mitigation techniques.", marks=7, part_label="Part B", repeat_group="Routing Algorithms", exam_year=2024),
        ExtractedQuestion(paper_id=p2.id, subject_id=it_net.id, module_id=m1.id, topic_id=t1.id, question_text="Explain CIDR route aggregation with longest prefix match example.", marks=7, part_label="Part B", repeat_group="CIDR Subnetting", exam_year=2023),
        ExtractedQuestion(paper_id=p2.id, subject_id=it_net.id, module_id=m4.id, topic_id=t5.id, question_text="Illustrate iterative vs recursive DNS resolution with hierarchy diagram.", marks=7, part_label="Part B", repeat_group="DNS Resolution", exam_year=2023),
    ]
    db.add_all(sample_qs)
    db.commit()

    recompute_subject_analytics(db, it_net.id)
    recompute_subject_analytics(db, cse_os.id)
    recompute_subject_analytics(db, ece_lic.id)

    for topic in [t1, t2, t3, os_t1, lic_t1]:
        generate_topic_note(db, topic, "BEGINNER_FRIENDLY")
