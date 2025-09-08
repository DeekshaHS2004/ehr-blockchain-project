import React, { useEffect, useState } from 'react';
import { getPatientRecords } from '../services/api';
import RecordList from '../components/Records/RecordList';

const PatientDashboard = () => {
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
            <h1>Patient Dashboard</h1>
            <RecordList records={records} />
        </div>
    );
};

export default PatientDashboard;