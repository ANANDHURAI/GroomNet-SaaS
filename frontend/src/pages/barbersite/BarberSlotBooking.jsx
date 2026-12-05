import { DateSelector } from "../../components/mini ui/DateSelector";
import { TimeSlotSelector } from "../../components/mini ui/TimeSlotSelector";
import { Card } from "../../components/mini ui/Card";
import { Button } from "../../components/mini ui/Button";
import { MySlots } from "../../components/mini ui/MySlots";
import BarberSidebar from "../../components/barbercompo/BarberSidebar";
import { useEffect, useState } from "react";
import apiClient from "../../slices/api/apiIntercepters";
import { ChevronLeft, Check, Calendar } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import GlobalBookingNotifier from "../../components/notification/GlobalBookingNotifier";
import { useBooking } from "../../contexts/BookingContext";
import Pagination from "../../components/common/Pagination";



export const BarberSlotBooking = () => {
  const [currentStep, setCurrentStep] = useState('date');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [mySlots, setMySlots] = useState([]);
  const [loading, setLoading] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { currentBooking, notification, setNotification } = useBooking();
  
  const isOnWorkingAreaPage = location.pathname.includes('/instant-booking');

  useEffect(() => {
    fetchMySlots(1, pageSize);
  }, []);

  const fetchMySlots = async (
    page = currentPage,
    size = pageSize
  ) => {
    try {
      setSlotsLoading(true);

      const response = await apiClient.get('/barbersite/barber-slots/', {
        params: {
          upcoming: 'true',
          page,
          page_size: size,
        },
      });

      const data = response.data;
      const slotsData = Array.isArray(data?.results)
        ? data.results
        : [];

      const count = data?.count ?? slotsData.length;

      setMySlots(slotsData);
      setTotalCount(count);
      setTotalPages(Math.max(1, Math.ceil(count / size)));
      setCurrentPage(page);

    } catch (error) {
      console.error('Error fetching slots:', error);
      setMySlots([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setSelectedSlots([]);
    setCurrentStep('slots');
  };

  const handleConfirmSlots = async () => {
    if (selectedSlots.length === 0) return;
    
    setLoading(true);
    try {
      const promises = selectedSlots.map(slotTime => {
        let [startTime, endTime] = slotTime.split('-');
        
        if (startTime.length === 5) startTime += ':00';
        if (endTime.length === 5) endTime += ':00';

        if (endTime === '24:00:00' || endTime === '00:00:00') {
             endTime = '23:59:59';
        }

        const slotData = {
          date: selectedDate,
          start_time: startTime,
          end_time: endTime    
        };
        return apiClient.post('/barbersite/barber-slots/create-slot/', slotData);
      });
      
      const results = await Promise.all(promises);
      setCurrentStep('success');
      await fetchMySlots(1, pageSize);
      
      setSelectedSlots([]);
    } catch (error) {
      console.error('Error creating slots:', error);
     
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setCurrentStep('date');
    setSelectedDate('');
    setSelectedSlots([]);
  };

  const handleCancelSlot = (slotId) => {
    setMySlots(mySlots.filter(slot => slot.id !== slotId));
  };

  return (
    <div className="flex min-h-screen bg-gray-50">

      <BarberSidebar />
      
      <div className="flex-1 ml-64"> 
        <GlobalBookingNotifier
        currentBooking={currentBooking}
        notification={notification}
        setNotification={setNotification}
        navigate={navigate}
        location={location}
        isOnWorkingAreaPage={isOnWorkingAreaPage}
      />
        <div className="max-w-5xl mx-auto p-6 space-y-6">
          <div className="text-center mb-8">
            <h1 className="pt-6 text-3xl font-bold text-gray-900 mb-2">Manage Your Availability</h1>
            <p className="text-gray-600">Set your working hours and manage your slots</p>
          </div>

          {currentStep === 'date' && (
            <DateSelector 
              onDateSelect={handleDateSelect}
              selectedDate={selectedDate}
            />
          )}

          {currentStep === 'slots' && (
            <div className="space-y-6">
              <TimeSlotSelector
                selectedDate={selectedDate}
                onSlotsSelect={setSelectedSlots}
                selectedSlots={selectedSlots}
              />
              
              <div className="flex justify-between items-center">
                <Button variant="secondary" onClick={() => setCurrentStep('date')}>
                  <ChevronLeft className="w-4 h-4" />
                  Back to Date
                </Button>
                
                <Button 
                  variant="success"
                  onClick={handleConfirmSlots}
                  disabled={selectedSlots.length === 0 || loading}
                >
                  <Check className="w-4 h-4" />
                  {loading ? 'Confirming...' : `Confirm ${selectedSlots.length} Slot${selectedSlots.length > 1 ? 's' : ''}`}
                </Button>
              </div>
            </div>
          )}

          {currentStep === 'success' && (
            <Card className="p-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Slots Booked!</h2>
              <p className="text-gray-600 mb-6">Your availability has been successfully updated</p>
              <Button onClick={handleReset}>
                <Calendar className="w-4 h-4" />
                Book More Slots
              </Button>
            </Card>
          )}

          <MySlots
            slots={mySlots}
            onCancelSlot={handleCancelSlot}
            onRefetch={fetchMySlots}
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={totalCount}
            pageSize={pageSize}
            onPageChange={(page) => fetchMySlots(page, pageSize)}
            onPageSizeChange={(size) => {
              setPageSize(size);
              fetchMySlots(1, size);
            }}
            loading={slotsLoading}
          />
        </div>
      </div>
    </div>
  );
};

export default BarberSlotBooking;