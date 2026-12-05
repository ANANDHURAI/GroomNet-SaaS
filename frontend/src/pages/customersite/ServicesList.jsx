
import React, { useState, useEffect } from 'react';
import { ArrowLeft, Clock } from 'lucide-react';

import apiClient from '../../slices/api/apiIntercepters';
import Navbar from '../../components/basics/Navbar';
import Pagination from '../../components/common/Pagination';
import { useNavigate } from 'react-router-dom';

const Services = () => {
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Get category ID from URL
  const [categoryId] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('category_id');
  });

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch services whenever page or page size changes
  useEffect(() => {
    fetchServices();
  }, [currentPage, pageSize, categoryId]);

  const fetchServices = async () => {
    try {
      setLoading(true);

      const response = await apiClient.get(
        '/customersite/services/',
        {
          params: {
            page: currentPage,
            page_size: pageSize,
            ...(categoryId && { category_id: categoryId }),
          },
        }
      );

      const data = response.data;

      // Support both paginated and non-paginated responses
      if (Array.isArray(data)) {
        setServices(data);
        setTotalCount(data.length);
        setTotalPages(1);
      } else {
        const results = data?.results || [];
        const count = data?.count || 0;

        setServices(results);
        setTotalCount(count);
        setTotalPages(
          Math.max(1, Math.ceil(count / pageSize))
        );
      }

    } catch (error) {
      console.error('Error fetching services:', error);
      setServices([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  // Existing service selection functionality
  const handleServiceSelect = (service) => {
    const bookingType = sessionStorage.getItem('bookingType');

    if (bookingType === 'INSTANT_BOOKING') {
      navigate(
        `/add-address?service_id=${service.id}&service_name=${encodeURIComponent(service.name)}`
      );
    } else {
      navigate(
        `/select-barber?service_id=${service.id}&service_name=${encodeURIComponent(service.name)}`
      );
    }
  };

  // Pagination handlers
  const handlePageChange = (page) => {
    if (
      page >= 1 &&
      page <= totalPages &&
      page !== currentPage
    ) {
      setCurrentPage(page);
    }
  };

  const handlePageSizeChange = (size) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const handleBack = () => {
    window.history.back();
  };

  // Initial loading
  if (loading && services.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <div className="flex min-h-[70vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-200 border-t-purple-600"></div>

            <p className="text-sm text-gray-500">
              Loading services...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">

        {/* Back button */}
        <button
          onClick={handleBack}
          className="mb-6 flex items-center text-gray-600 transition hover:text-purple-700"
        >
          <ArrowLeft className="mr-2 h-5 w-5" />
          Back
        </button>

        {/* Page heading */}
        <div className="mb-10 text-center">
          <h2 className="mb-2 text-3xl font-bold text-gray-900">
            Select Service
          </h2>

          <p className="text-sm text-gray-600">
            Choose the service you need
          </p>
        </div>

        {/* Services list */}
        {services.length > 0 ? (
          <div
            className={`space-y-6 transition-opacity duration-200 ${
              loading ? 'opacity-60' : 'opacity-100'
            }`}
          >
            {services.map((service) => (
              <div
                key={service.id}
                onClick={() => handleServiceSelect(service)}
                className="mx-auto w-full max-w-4xl cursor-pointer rounded-xl bg-white p-5 shadow-md transition-shadow hover:shadow-lg"
              >
                <div className="flex items-start space-x-5">

                  <img
                    src={service.image || '/api/placeholder/80/80'}
                    alt={service.name}
                    className="h-24 w-24 rounded-lg object-cover"
                  />

                  <div className="flex-1">
                    <h3 className="mb-1 text-xl font-semibold text-gray-800">
                      {service.name}
                    </h3>

                    {service.description && (
                      <p className="mb-2 text-sm text-gray-600">
                        {service.description}
                      </p>
                    )}

                    <div className="flex items-center space-x-6 text-sm text-gray-500">

                      <div>
                        ₹{service.price}
                      </div>

                      <div className="flex items-center">
                        <Clock className="mr-1 h-4 w-4" />
                        {service.duration_minutes} min
                      </div>

                    </div>
                  </div>

                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
            <p className="text-lg font-medium text-gray-700">
              No services available for this category
            </p>
          </div>
        )}

        {/* Reusable pagination */}
        {totalCount > 0 && (
          <div className="mx-auto mt-8 max-w-4xl">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalCount={totalCount}
              pageSize={pageSize}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              loading={loading}
              itemLabel="services"
            />
          </div>
        )}

      </main>
    </div>
  );
};

export default Services;
