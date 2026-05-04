import React, { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Button from '../components/ui/Button';
import axios from 'axios';

interface PersonalInfo {
  dateOfBirth?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
  };
  phoneNumber?: string;
  occupation?: string;
  ssn?: string;
}

const ProfilePage: React.FC = () => {
  const { user, token, updateUser } = useAuth();
  const navigate = useNavigate();

  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>({
    dateOfBirth: '',
    address: {
      street: '',
      city: '',
      state: '',
      zip: ''
    },
    phoneNumber: '',
    occupation: '',
    ssn: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name.startsWith('address.')) {
      const field = name.split('.')[1];
      setPersonalInfo((prev) => ({
        ...prev,
        address: {
          ...prev.address,
          [field]: value
        }
      }));
    } else {
      setPersonalInfo((prev) => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const response = await axios.put(
        `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/user/personal-info`,
        { personalInfo },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        setSuccess('Personal information updated successfully');
        if (response.data.user) {
          updateUser(response.data.user);
        }
      } else {
        setError(
          response.data.error || 'Failed to update personal information'
        );
      }
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
          err.message ||
          'Failed to update personal information'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      {/* Header */}
      <header className='bg-white shadow-sm'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4'>
          <div className='flex items-center justify-between'>
            <h1 className='text-2xl font-bold text-gray-900'>
              Profile Settings
            </h1>
            <Button variant='outline' onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        <div className='bg-white shadow sm:rounded-lg'>
          <div className='px-4 py-5 sm:p-6'>
            <h3 className='text-lg font-medium leading-6 text-gray-900 mb-6'>
              Personal Information
            </h3>

            {error && (
              <div className='mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm'>
                {error}
              </div>
            )}

            {success && (
              <div className='mb-4 bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-md text-sm'>
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className='space-y-6'>
              <div>
                <label
                  htmlFor='dateOfBirth'
                  className='block text-sm font-medium text-gray-700'
                >
                  Date of Birth
                </label>
                <input
                  id='dateOfBirth'
                  type='date'
                  name='dateOfBirth'
                  value={personalInfo.dateOfBirth || ''}
                  onChange={handleChange}
                  className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                />
              </div>

              <div className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
                <div>
                  <label
                    htmlFor='street'
                    className='block text-sm font-medium text-gray-700'
                  >
                    Street Address
                  </label>
                  <input
                    id='street'
                    type='text'
                    name='address.street'
                    value={personalInfo.address?.street || ''}
                    onChange={handleChange}
                    className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                  />
                </div>

                <div>
                  <label
                    htmlFor='city'
                    className='block text-sm font-medium text-gray-700'
                  >
                    City
                  </label>
                  <input
                    id='city'
                    type='text'
                    name='address.city'
                    value={personalInfo.address?.city || ''}
                    onChange={handleChange}
                    className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                  />
                </div>
              </div>

              <div className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
                <div>
                  <label
                    htmlFor='state'
                    className='block text-sm font-medium text-gray-700'
                  >
                    State
                  </label>
                  <input
                    id='state'
                    type='text'
                    name='address.state'
                    value={personalInfo.address?.state || ''}
                    onChange={handleChange}
                    maxLength={2}
                    className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                    placeholder='CA'
                  />
                </div>

                <div>
                  <label
                    htmlFor='zip'
                    className='block text-sm font-medium text-gray-700'
                  >
                    ZIP Code
                  </label>
                  <input
                    id='zip'
                    type='text'
                    name='address.zip'
                    value={personalInfo.address?.zip || ''}
                    onChange={handleChange}
                    className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                    placeholder='12345'
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor='phoneNumber'
                  className='block text-sm font-medium text-gray-700'
                >
                  Phone Number
                </label>
                <input
                  id='phoneNumber'
                  type='tel'
                  name='phoneNumber'
                  value={personalInfo.phoneNumber || ''}
                  onChange={handleChange}
                  className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                  placeholder='(555) 123-4567'
                />
              </div>

              <div>
                <label
                  htmlFor='occupation'
                  className='block text-sm font-medium text-gray-700'
                >
                  Occupation
                </label>
                <input
                  id='occupation'
                  type='text'
                  name='occupation'
                  value={personalInfo.occupation || ''}
                  onChange={handleChange}
                  className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                />
              </div>

              <div>
                <label
                  htmlFor='ssn'
                  className='block text-sm font-medium text-gray-700'
                >
                  Social Security Number
                </label>
                <input
                  id='ssn'
                  type='text'
                  name='ssn'
                  value={personalInfo.ssn || ''}
                  onChange={handleChange}
                  className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                  placeholder='XXX-XX-XXXX'
                />
                <p className='mt-1 text-sm text-gray-500'>
                  Your SSN is encrypted and never shared
                </p>
              </div>

              <div className='pt-4'>
                <Button type='submit' isLoading={isLoading}>
                  Save Personal Information
                </Button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProfilePage;
