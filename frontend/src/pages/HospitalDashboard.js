import React, { useEffect, useState } from 'react';
import { getPatientRecords } from '../services/api';

const HospitalDashboard = () => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchRecords = async () => {
            try {
                const data = await getPatientRecords();
                setRecords(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchRecords();
    }, []);

    if (loading) {
        return <div>Loading...</div>;
    }

    if (error) {
        return <div>Error: {error}</div>;
    }

    return (
        <div>
            <h1>Hospital Dashboard</h1>
            <h2>Patient Records</h2>
            <ul>
                {records.map(record => (
                    <li key={record.id}>
                        <h3>{record.patientName}</h3>
                        <p>{record.details}</p>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default HospitalDashboard;