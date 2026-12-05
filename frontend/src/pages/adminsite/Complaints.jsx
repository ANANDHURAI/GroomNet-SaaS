
import React, { useEffect, useState } from 'react';
import apiClient from '../../slices/api/apiIntercepters';
import AdminSidebar from '../../components/admincompo/AdminSidebar';
import Pagination from '../../components/common/Pagination';
import { Search, Filter, UserCircle, AlertCircle, CalendarCheck, Eye } from 'lucide-react';

function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async (page = 1, size = pageSize) => {
    try {
      setLoading(true);

      const response = await apiClient.get('/adminsite/complaints/', {
        params: {
          page: page,
          page_size: size
        }
      });

      const responseData = response.data;
      const complaintList = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData.results)
          ? responseData.results
          : [];

      const count = Array.isArray(responseData)
        ? responseData.length
        : (responseData.count || 0);

      setComplaints(complaintList);
      setTotalCount(count);
      setTotalPages(Math.max(1, Math.ceil(count / size)));
      setCurrentPage(page);
      setPageSize(size);

    } catch (error) {
      console.error('Error fetching complaints:', error);
      setComplaints([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page) => {
    fetchComplaints(page, pageSize);
  };

  const handlePageSizeChange = (size) => {
    fetchComplaints(1, size);
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await apiClient.patch(`/adminsite/complaints/${id}/update-status/`, {
        complaint_status: newStatus,
      });

      await fetchComplaints(currentPage, pageSize);

    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const filteredComplaints = complaints.filter((complaint) => {
    const userName = complaint.user?.name || complaint.user?.username || '';

    const matchesSearch =
      complaint.complaint_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      userName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter = filterStatus
      ? complaint.complaint_status === filterStatus
      : true;

    return matchesSearch && matchesFilter;
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'PENDING':
        return <AlertCircle className="inline text-yellow-500 mr-1" size={16} />;
      case 'UNDER_REVIEW':
        return <AlertCircle className="inline text-orange-500 mr-1" size={16} />;
      case 'ACTION_TAKEN':
        return <AlertCircle className="inline text-blue-500 mr-1" size={16} />;
      case 'RESOLVED':
        return <CalendarCheck className="inline text-green-600 mr-1" size={16} />;
      case 'REJECTED':
        return <AlertCircle className="inline text-red-600 mr-1" size={16} />;
      case 'CLOSED':
        return <AlertCircle className="inline text-gray-600 mr-1" size={16} />;
      default:
        return null;
    }
  };

  return (
    <div className="flex bg-gray-100 min-h-screen">
      <AdminSidebar />

      <div className="ml-72 w-full p-6 bg-gray-50 min-h-screen">
        <h2 className="text-3xl font-bold text-indigo-700 flex items-center gap-2 mb-6">
          <AlertCircle className="text-indigo-700" /> Complaints Management
        </h2>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative w-full sm:w-1/2">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by user or title..."
              className="border border-gray-300 pl-10 pr-4 py-2 rounded-md shadow-sm w-full focus:outline-none focus:ring-2 focus:ring-indigo-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="relative w-full sm:w-1/4">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <select
              className="border border-gray-300 pl-10 pr-4 py-2 rounded-md shadow-sm w-full focus:outline-none focus:ring-2 focus:ring-indigo-400"
              onChange={(e) => setFilterStatus(e.target.value)}
              value={filterStatus}
            >
              <option value="">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="ACTION_TAKEN">Action Taken</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
        </div>

        {/* Complaints Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse bg-white rounded-lg shadow-sm overflow-hidden">
            <thead className="bg-indigo-600 text-white">
              <tr>
                <th className="p-3 text-left text-sm font-semibold">User</th>
                <th className="p-3 text-left text-sm font-semibold">Complaint</th>
                <th className="p-3 text-left text-sm font-semibold">Status</th>
                <th className="p-3 text-left text-sm font-semibold">Change Status</th>
                <th className="p-3 text-left text-sm font-semibold">Created</th>
                <th className="p-3 text-left text-sm font-semibold">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200">
              {filteredComplaints.map((complaint) => (
                <tr key={complaint.id} className="hover:bg-gray-100 transition">
                  <td className="p-3 flex items-center gap-2 text-gray-800">
                    <UserCircle size={18} className="text-indigo-600" />
                    {complaint.user?.name || complaint.user?.username || 'Unknown User'}
                  </td>

                  <td className="p-3 text-gray-700">
                    {complaint.complaint_name}
                  </td>

                  <td className="p-3 text-sm font-medium">
                    {getStatusIcon(complaint.complaint_status)}
                    {complaint.complaint_status.replace('_', ' ')}
                  </td>

                  <td className="p-3">
                    <select
                      value={complaint.complaint_status}
                      onChange={(e) => handleStatusChange(complaint.id, e.target.value)}
                      className="border border-gray-300 px-3 py-1 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="PENDING">Pending</option>
                      <option value="UNDER_REVIEW">Under Review</option>
                      <option value="ACTION_TAKEN">Action Taken</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="REJECTED">Rejected</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </td>

                  <td className="p-3 text-sm text-gray-600">
                    {new Date(complaint.created_at).toLocaleString()}
                  </td>
                  <td className="p-3">
                    <button
                      onClick={() => setSelectedComplaint(complaint)}
                      className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-md text-sm"
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {selectedComplaint && (
            <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

                <div className="flex justify-between items-center p-5 border-b">
                  <h3 className="text-xl font-bold text-indigo-700">
                    Complaint Details
                  </h3>

                  <button
                    onClick={() => setSelectedComplaint(null)}
                    className="text-gray-500 hover:text-gray-800 text-2xl"
                  >
                    &times;
                  </button>
                </div>

                <div className="p-6 space-y-5">

                  <div>
                    <p className="text-sm text-gray-500">User</p>
                    <p className="font-semibold text-gray-800">
                      {selectedComplaint.user?.name ||
                        selectedComplaint.user?.username ||
                        'Unknown User'}
                    </p>
                    <p className="text-sm text-gray-600">
                      {selectedComplaint.user?.email || 'No email available'}
                    </p>
                    <p className="text-sm text-gray-600">
                      {selectedComplaint.user?.phone || 'No phone available'}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Complaint Title</p>
                    <p className="font-semibold text-gray-800">
                      {selectedComplaint.complaint_name}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Description</p>
                    <p className="text-gray-700 whitespace-pre-wrap">
                      {selectedComplaint.description || 'No description provided.'}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <p className="font-semibold text-gray-800">
                      {selectedComplaint.complaint_status.replace('_', ' ')}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Created At</p>
                    <p className="text-gray-700">
                      {new Date(selectedComplaint.created_at).toLocaleString()}
                    </p>
                  </div>

                  {selectedComplaint.image && (
                    <div>
                      <p className="text-sm text-gray-500 mb-2">
                        Uploaded Complaint Image
                      </p>

                      <a
                        href={selectedComplaint.image}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <img
                          src={selectedComplaint.image}
                          alt="Complaint attachment"
                          className="max-h-80 rounded-lg border object-contain"
                        />
                      </a>
                    </div>
                  )}

                </div>

                <div className="p-5 border-t">
                  <button
                    onClick={() => setSelectedComplaint(null)}
                    className="w-full bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-md"
                  >
                    Close
                  </button>
                </div>

              </div>
            </div>
          )}          

          {filteredComplaints.length === 0 && (
            <p className="text-center text-gray-500 mt-6">
              {loading ? 'Loading complaints...' : 'No complaints found.'}
            </p>
          )}
        </div>

        {totalCount > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={totalCount}
            pageSize={pageSize}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            loading={loading}
            itemLabel="complaints"
          />
        )}
      </div>
    </div>
  );
}

export default Complaints;
