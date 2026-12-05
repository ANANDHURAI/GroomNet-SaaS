
import React from 'react';
import TableList from '../../components/admincompo/TableList';
import AdminSidebar from '../../components/admincompo/AdminSidebar';

function BarbersList() {
    return (
        <div className="flex min-h-screen bg-gray-50">
            <div className="w-72">
                <AdminSidebar />
            </div>

            <TableList
                listname="Barbers List"
                endpoint="/adminsite/barbers-list/"
            />
        </div>
    );
}

export default BarbersList;
