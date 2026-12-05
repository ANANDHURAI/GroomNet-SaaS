
import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';

import apiClient from '../../slices/api/apiIntercepters';
import Navbar from '../../components/basics/Navbar';
import Pagination from '../../components/common/Pagination';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);


  useEffect(() => {
    fetchCategories();
  }, [currentPage, pageSize]);

  const fetchCategories = async () => {
    try {
      setLoading(true);

      const response = await apiClient.get(
        '/customersite/categories/',
        {
          params: {
            page: currentPage,
            page_size: pageSize,
          },
        }
      );

      const data = response.data;

     
      if (Array.isArray(data)) {
        setCategories(data);
        setTotalCount(data.length);
        setTotalPages(1);
      } else {
        const results = data?.results || [];
        const count = data?.count || 0;

        setCategories(results);
        setTotalCount(count);
        setTotalPages(Math.max(1, Math.ceil(count / pageSize)));
      }

    } catch (error) {
      console.error('Error fetching categories:', error);

      setCategories([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const handleCategorySelect = (categoryId) => {
    window.location.href = `/services?category_id=${categoryId}`;
  };

  const handleBack = () => {
    window.history.back();
  };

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

  if (loading && categories.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <div className="flex min-h-[70vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-200 border-t-purple-600"></div>
            <p className="text-sm text-gray-500">
              Loading categories...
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
          <h2 className="mb-2 text-3xl font-bold text-gray-800">
            Select Category
          </h2>

          <p className="text-gray-600">
            Choose a service category
          </p>
        </div>

        {/* Category cards */}
        {categories.length > 0 ? (
          <div
            className={`grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 ${
              loading ? 'opacity-60' : ''
            }`}
          >
            {categories.map((category) => (
              <div
                key={category.id}
                onClick={() => handleCategorySelect(category.id)}
                className="group cursor-pointer overflow-hidden rounded-xl bg-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <img
                  src={category.image || '/api/placeholder/300/200'}
                  alt={category.name}
                  className="h-44 w-full object-cover transition duration-300 group-hover:scale-105"
                />

                <div className="relative bg-white p-4">
                  <h3 className="text-center text-lg font-semibold text-gray-800 transition group-hover:text-purple-700">
                    {category.name}
                  </h3>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
            <p className="text-lg font-medium text-gray-700">
              No categories available
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Please check back later.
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
              itemLabel="categories"
            />
          </div>
        )}

      </main>
    </div>
  );
};

export default Categories;
