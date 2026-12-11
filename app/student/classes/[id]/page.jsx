    "use client";

    import { useEffect, useState } from "react";
    import { useParams, useRouter } from "next/navigation";
    import styles from "./class-details.module.css";

    export default function StudentClassDetails() {
        const params = useParams();
        const router = useRouter();

        const [classDetails, setClassDetails] = useState(null);
        const [attendance, setAttendance] = useState(null);
        const [attendanceHistory, setAttendanceHistory] = useState([]);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState("");

        useEffect(() => {
            let ignore = false;

            async function fetchClassDetails() {
                try {
                    const response = await fetch(
                        `/api/student/classes/${params.id}`,
                        { credentials: "include" },
                    );

                    const data = await response.json();

                    if (!response.ok || !data.success) {
                        throw new Error(
                            data.message ||
                                "Failed to load class details.",
                        );
                    }

                    if (!ignore) {
                        setClassDetails(data.class);
                        setAttendance(data.attendance);
                        setAttendanceHistory(
                            data.attendance_history || [],
                        );
                    }
                } catch (err) {
                    if (!ignore) setError(err.message);
                } finally {
                    if (!ignore) setLoading(false);
                }
            }

            fetchClassDetails();

            return () => {
                ignore = true;
            };
        }, [params.id]);

        if (loading) {
            return (
                <div className={styles.loading}>Loading class details...</div>
            );
        }

        if (error) {
            return (
                <main className={styles.container}>
                    <p className={styles.error}>{error}</p>
                    <button onClick={() => router.push("/student/classes")}>
                        Back to Classes
                    </button>
                </main>
            );
        }

        if (!classDetails || !attendance) return null;

        const statistics = [
            { label: "Total Records", value: attendance.total_records },
            { label: "Present", value: attendance.present },
            { label: "Absent", value: attendance.absent },
            { label: "Late", value: attendance.late },
            { label: "Excused", value: attendance.excused },
            {
                label: "Attendance Rate",
                value:
                    attendance.attendance_percentage !== null
                        ? `${attendance.attendance_percentage.toFixed(2)}%`
                        : "N/A",
            },
        ];

        return (
            <main className={styles.container}>
                <button
                    className={styles.backButton}
                    onClick={() => router.push("/student/classes")}
                >
                    ← Back to Classes
                </button>

                <section className={styles.header}>
                    <h1>{classDetails.class_name}</h1>

                    <p>
                        {classDetails.description ||
                            "No class description available."}
                    </p>

                    <div className={styles.details}>
                        <p>
                            <strong>Teacher:</strong>{" "}
                            {classDetails.teacher_first_name}{" "}
                            {classDetails.teacher_last_name}
                        </p>

                        <p>
                            <strong>Enrolled:</strong>{" "}
                            {new Date(
                                classDetails.enrolled_at,
                            ).toLocaleDateString()}
                        </p>
                    </div>
                </section>

                <section className={styles.statistics}>
                    <h2>Attendance Summary</h2>

                    <div className={styles.grid}>
                        {statistics.map((item) => (
                            <div
                                className={styles.card}
                                key={item.label}
                            >
                                <p>{item.label}</p>
                                <h3>{item.value}</h3>
                            </div>
                        ))}
                    </div>
                </section>
                <section className={styles.historySection}>
                    <div className={styles.sectionHeader}>
                        <h2>Attendance History</h2>
                        <p>
                            Your complete attendance records for this
                            class.
                        </p>
                    </div>

                    {attendanceHistory.length === 0 ? (
                        <div className={styles.empty}>
                            No attendance records available yet.
                        </div>
                    ) : (
                        <div className={styles.tableWrapper}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th>Remarks</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {attendanceHistory.map(
                                        (record) => (
                                            <tr key={record.id}>
                                                <td>
                                                    {new Date(
                                                        `${record.attendance_date}T00:00:00`,
                                                    ).toLocaleDateString()}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`${styles.status} ${
                                                            styles[
                                                                record.status.toLowerCase()
                                                            ]
                                                        }`}
                                                    >
                                                        {
                                                            record.status
                                                        }
                                                    </span>
                                                </td>

                                                <td>
                                                    {record.remarks ||
                                                        "—"}
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </main>
        );
    }
