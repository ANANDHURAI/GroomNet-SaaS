
import React, { createContext, useContext, useState, useCallback } from 'react';
import apiClient from '../slices/api/apiIntercepters';

const ServiceContext = createContext();

export const useService = () => {
  const context = useContext(ServiceContext);
  if (!context) {
    throw new Error('useService must be used within a ServiceProvider');
  }
  return context;
};

export const ServiceProvider = ({ children }) => {
  const [myServices, setMyServices] = useState([]);
  const [serviceCount, setServiceCount] = useState(0);
  const [totalPrice, setTotalPrice] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [loading, setLoading] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(3);
  const [totalPages, setTotalPages] = useState(1);

  const fetchMyServices = useCallback(async (page = 1, size = pageSize) => {
    try {
      setLoading(true);

      const response = await apiClient.get(
        '/barbersite/barber-services/my_services/',
        {
          params: {
            page,
            page_size: size
          }
        }
      );

      const data = response.data;

      setMyServices(data.results || []);
      setServiceCount(data.count || 0);
      setTotalPrice(Number(data.total_price || 0));
      setTotalDuration(Number(data.total_duration || 0));

      setCurrentPage(page);
      setPageSize(size);
      setTotalPages(Math.max(1, Math.ceil((data.count || 0) / size)));

    } catch (error) {
      console.error('Error fetching my services:', error);
    } finally {
      setLoading(false);
    }
  }, [pageSize]);

  const handlePageChange = (page) => {
    fetchMyServices(page, pageSize);
  };

  const handlePageSizeChange = (size) => {
    fetchMyServices(1, size);
  };

  const addService = useCallback(async (serviceId) => {
    try {
      const response = await apiClient.post(
        '/barbersite/barber-services/add_service/',
        {
          service_id: serviceId
        }
      );

      await fetchMyServices(1, pageSize);

      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error adding service:', error);
      return {
        success: false,
        error: error.response?.data?.error || 'Failed to add service'
      };
    }
  }, [fetchMyServices, pageSize]);

  const removeService = useCallback(async (barberServiceId) => {
    try {
      await apiClient.delete(
        `/barbersite/barber-services/${barberServiceId}/remove_service/`
      );

      await fetchMyServices(1, pageSize);

      return { success: true };
    } catch (error) {
      console.error('Error removing service:', error);
      return { success: false, error: 'Failed to remove service' };
    }
  }, [fetchMyServices, pageSize]);

  const value = {
    myServices,
    serviceCount,
    totalPrice,
    totalDuration,
    loading,
    currentPage,
    pageSize,
    totalPages,
    fetchMyServices,
    handlePageChange,
    handlePageSizeChange,
    addService,
    removeService
  };

  return (
    <ServiceContext.Provider value={value}>
      {children}
    </ServiceContext.Provider>
  );
};
