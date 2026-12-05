import React from 'react';
import TableList from '../../components/admincompo/TableList';
import AdminSidebar from '../../components/admincompo/AdminSidebar';

function CustomersList() {
    return (
        <div className="flex min-h-screen bg-gray-50">
            <div className="w-72">
                <AdminSidebar />
            </div>

            <TableList
                listname="Customers List"
                endpoint="/adminsite/customers-list/"
            />
        </div>
    );
}

export default CustomersList;