import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Button from '../components/ui/Button';
import axios from 'axios';

interface TaxReturn {
  _id: string;
  year: number;
  filingStatus: string;
  status: string;
  createdAt: string;
}

const DashboardPage: React.FC = () => {
  const [taxReturns, setTaxReturns] = useState<TaxReturn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTaxReturns = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/tax`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (response.data.success) {
          setTaxReturns(response.data.taxReturns);
        } else {
          setError(response.data.error || 'Failed to fetch tax returns');
        }
      } catch (err: any) {
        setError(
          err.response?.data?.error ||
            err.message ||
            'Failed to fetch tax returns'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTaxReturns();
  }, [token]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      draft: 'bg-yellow-100 text-yellow-800',
      calculated: 'bg-green-100 text-green-800',
      ready_for_pdf: 'bg-blue-100 text-blue-800',
      completed: 'bg-purple-100 text-purple-800'
    };

    const colorClass =
      statusColors[status as keyof typeof statusColors] ||
      'bg-gray-100 text-gray-800';
    const displayStatus = status.replace(/_/g, ' ');

    return (
      <span
        className={`px-2 py-1 text-xs font-medium rounded-full ${colorClass}`}
      >
        {displayStatus}
      </span>
    );
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      {/* Header */}
      <header className='bg-white shadow-sm'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4'>
          <div className='flex items-center justify-between'>
            <div>
              <h1 className='text-2xl font-bold text-gray-900'>
                Tax Calculator Dashboard
              </h1>
              <p className='text-sm text-gray-500'>
                Welcome, {user?.firstName} {user?.lastName}
              </p>
            </div>
            <div className='flex items-center space-x-4'>
              <Link
                to='/profile'
                className='text-sm font-medium text-gray-700 hover:text-gray-900'
              >
                Profile
              </Link>
              <Button variant='outline' onClick={handleLogout}>
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        <div className='flex justify-between items-center mb-6'>
          <h2 className='text-lg font-medium text-gray-900'>
            Your Tax Returns
          </h2>
          <Button onClick={() => navigate('/tax')}>
            Create New Tax Return
          </Button>
        </div>

        {error && (
          <div className='mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md'>
            {error}
          </div>
        )}

        {loading ? (
          <div className='flex justify-center py-12'>
            <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600'></div>
          </div>
        ) : taxReturns.length === 0 ? (
          <div className='text-center py-12 bg-white rounded-lg shadow'>
            <svg
              className='mx-auto h-12 w-12 text-gray-400'
              fill='none'
              stroke='currentColor'
              viewBox='0 0 24 24'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='2'
                d='M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'
              />
            </svg>
            <h3 className='mt-4 text-lg font-medium text-gray-900'>
              No tax returns yet
            </h3>
            <p className='mt-2 text-sm text-gray-500'>
              Get started by creating your first tax return.
            </p>
            <Button className='mt-6' onClick={() => navigate('/tax')}>
              Create Tax Return
            </Button>
          </div>
        ) : (
          <div className='bg-white shadow overflow-hidden sm:rounded-lg'>
            <ul role='list' className='divide-y divide-gray-200'>
              {taxReturns.map((taxReturn) => (
                <li key={taxReturn._id}>
                  <Link
                    to={`/tax/${taxReturn._id}`}
                    className='block hover:bg-gray-50 transition-colors'
                  >
                    <div className='px-4 py-4 sm:px-6'>
                      <div className='flex items-center justify-between'>
                        <div className='flex items-center'>
                          <div className='text-lg font-medium text-primary-600'>
                            Tax Year {taxReturn.year}
                          </div>
                          <div className='ml-4'>
                            {getStatusBadge(taxReturn.status)}
                          </div>
                        </div>
                        <div className='text-sm text-gray-500'>
                          Created:{' '}
                          {new Date(taxReturn.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className='mt-2 text-sm text-gray-600'>
                        Filing Status:{' '}
                        {taxReturn.filingStatus.replace(/_/g, ' ')}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  );
};

export default DashboardPage;
