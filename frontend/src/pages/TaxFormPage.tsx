import React, { useState, useEffect, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Button from '../components/ui/Button';
import axios from 'axios';

interface TaxReturnData {
  _id?: string;
  year: number;
  filingStatus:
    | 'single'
    | 'married_joint'
    | 'married_separate'
    | 'head_household'
    | 'qualifying_widow';
  w2: {
    employerName?: string;
    employerEIN?: string;
    wages: number;
    federalTaxWithheld: number;
    socialSecurityWages?: number;
    socialSecurityTaxWithheld?: number;
    medicareWages?: number;
    medicareTaxWithheld?: number;
  };
  additionalIncome: {
    interestIncome: number;
    dividendIncome: number;
    businessIncome: number;
    rentalIncome: number;
    capitalGains: number;
    unemploymentIncome: number;
    otherIncome: number;
  };
  deductions: {
    standardDeduction: boolean;
    itemizedDeductions?: {
      medicalExpenses: number;
      stateTaxes: number;
      propertyTaxes: number;
      mortgageInterest: number;
      charitableDonations: number;
      otherItemized: number;
    };
  };
  credits: {
    childTaxCredit: number;
    earnedIncomeCredit: number;
    otherCredits: number;
  };
}

const TaxFormPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<TaxReturnData>({
    year: new Date().getFullYear(),
    filingStatus: 'single',
    w2: {
      wages: 0,
      federalTaxWithheld: 0
    },
    additionalIncome: {
      interestIncome: 0,
      dividendIncome: 0,
      businessIncome: 0,
      rentalIncome: 0,
      capitalGains: 0,
      unemploymentIncome: 0,
      otherIncome: 0
    },
    deductions: {
      standardDeduction: true
    },
    credits: {
      childTaxCredit: 0,
      earnedIncomeCredit: 0,
      otherCredits: 0
    }
  });

  const [calculations, setCalculations] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('personal');

  useEffect(() => {
    if (id) {
      fetchTaxReturn(id);
    }
  }, [id, token]);

  const fetchTaxReturn = async (taxId: string) => {
    setIsLoading(true);
    setError('');

    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/tax/${taxId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        setFormData(response.data.taxReturn);
      } else {
        setError(response.data.error || 'Failed to fetch tax return');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.error || err.message || 'Failed to fetch tax return'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;

    // Handle nested paths like "w2.wages"
    const parts = name.split('.');

    if (parts.length === 1) {
      setFormData((prev) => ({
        ...prev,
        [name]: type === 'number' ? parseFloat(value) || 0 : value
      }));
    } else if (parts.length === 2) {
      const [parent, child] = parts;
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...(prev as any)[parent],
          [child]: type === 'number' ? parseFloat(value) || 0 : value
        }
      }));
    } else if (parts.length === 3) {
      const [parent, child, grandchild] = parts;
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...(prev as any)[parent],
          [child]: {
            ...((prev as any)[parent][child] || {}),
            [grandchild]: type === 'number' ? parseFloat(value) || 0 : value
          }
        }
      }));
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    const parts = name.split('.');

    if (parts.length === 2) {
      const [parent, child] = parts;
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...(prev as any)[parent],
          [child]: checked
        }
      }));
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsSaving(true);

    try {
      const apiUrl =
        process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

      let response;
      if (formData._id) {
        // Update existing
        response = await axios.put(`${apiUrl}/tax/${formData._id}`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      } else {
        // Create new
        response = await axios.post(`${apiUrl}/tax`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      }

      if (response.data.success) {
        setFormData(response.data.taxReturn);
        setSuccess('Tax return saved successfully');
      } else {
        setError(response.data.error || 'Failed to save tax return');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.error || err.message || 'Failed to save tax return'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCalculate = async () => {
    if (!formData._id) {
      setError('Please save the tax return before calculating');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/tax/${formData._id}/calculate`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        setCalculations(response.data.calculations);
        setFormData(response.data.taxReturn);
        setActiveTab('results');
      } else {
        setError(response.data.error || 'Failed to calculate tax');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.error || err.message || 'Failed to calculate tax'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      {/* Header */}
      <header className='bg-white shadow-sm'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4'>
          <div className='flex items-center justify-between'>
            <h1 className='text-2xl font-bold text-gray-900'>
              {id ? `Tax Return ${formData.year}` : 'Create Tax Return'}
            </h1>
            <Button variant='outline' onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className='bg-white border-b border-gray-200'>
        <nav className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='flex space-x-8'>
            <button
              onClick={() => setActiveTab('personal')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'personal'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Personal & W-2
            </button>
            <button
              onClick={() => setActiveTab('income')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'income'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Additional Income
            </button>
            <button
              onClick={() => setActiveTab('deductions')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'deductions'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Deductions
            </button>
            <button
              onClick={() => setActiveTab('credits')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'credits'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Credits
            </button>
            <button
              onClick={() => setActiveTab('results')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'results'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Results
            </button>
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {error && (
          <div className='mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md'>
            {error}
          </div>
        )}

        {success && (
          <div className='mb-4 bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-md'>
            {success}
          </div>
        )}

        {isLoading && !formData._id ? (
          <div className='flex justify-center py-12'>
            <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600'></div>
          </div>
        ) : (
          <div className='bg-white shadow sm:rounded-lg p-6'>
            <form onSubmit={handleSave}>
              {/* Personal & W-2 Tab */}
              {activeTab === 'personal' && (
                <div className='space-y-6'>
                  <div>
                    <h3 className='text-lg font-medium text-gray-900 mb-4'>
                      Tax Year and Filing Status
                    </h3>
                    <div className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
                      <div>
                        <label
                          htmlFor='year'
                          className='block text-sm font-medium text-gray-700'
                        >
                          Tax Year
                        </label>
                        <select
                          id='year'
                          name='year'
                          value={formData.year}
                          onChange={handleInputChange}
                          className='mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm rounded-md'
                        >
                          {[2024, 2023, 2022, 2021, 2020].map((year) => (
                            <option key={year} value={year}>
                              {year}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor='filingStatus'
                          className='block text-sm font-medium text-gray-700'
                        >
                          Filing Status
                        </label>
                        <select
                          id='filingStatus'
                          name='filingStatus'
                          value={formData.filingStatus}
                          onChange={handleInputChange}
                          className='mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm rounded-md'
                        >
                          <option value='single'>Single</option>
                          <option value='married_joint'>
                            Married Filing Jointly
                          </option>
                          <option value='married_separate'>
                            Married Filing Separately
                          </option>
                          <option value='head_household'>
                            Head of Household
                          </option>
                          <option value='qualifying_widow'>
                            Qualifying Widow(er)
                          </option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className='text-lg font-medium text-gray-900 mb-4'>
                      W-2 Information
                    </h3>
                    <div className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
                      <div>
                        <label
                          htmlFor='w2-employerName'
                          className='block text-sm font-medium text-gray-700'
                        >
                          Employer Name
                        </label>
                        <input
                          id='w2-employerName'
                          type='text'
                          name='w2.employerName'
                          value={formData.w2.employerName || ''}
                          onChange={handleInputChange}
                          className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                        />
                      </div>
                      <div>
                        <label
                          htmlFor='w2-wages'
                          className='block text-sm font-medium text-gray-700'
                        >
                          Wages (Box 1)
                        </label>
                        <input
                          id='w2-wages'
                          type='number'
                          name='w2.wages'
                          value={formData.w2.wages}
                          onChange={handleInputChange}
                          min='0'
                          step='0.01'
                          className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                        />
                      </div>
                      <div>
                        <label
                          htmlFor='w2-federalTaxWithheld'
                          className='block text-sm font-medium text-gray-700'
                        >
                          Federal Tax Withheld (Box 2)
                        </label>
                        <input
                          id='w2-federalTaxWithheld'
                          type='number'
                          name='w2.federalTaxWithheld'
                          value={formData.w2.federalTaxWithheld}
                          onChange={handleInputChange}
                          min='0'
                          step='0.01'
                          className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Additional Income Tab */}
              {activeTab === 'income' && (
                <div className='space-y-6'>
                  <h3 className='text-lg font-medium text-gray-900 mb-4'>
                    Additional Income Sources
                  </h3>
                  <div className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
                    <div>
                      <label
                        htmlFor='interestIncome'
                        className='block text-sm font-medium text-gray-700'
                      >
                        Interest Income
                      </label>
                      <input
                        id='interestIncome'
                        type='number'
                        name='additionalIncome.interestIncome'
                        value={formData.additionalIncome.interestIncome}
                        onChange={handleInputChange}
                        min='0'
                        step='0.01'
                        className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                      />
                    </div>
                    <div>
                      <label
                        htmlFor='dividendIncome'
                        className='block text-sm font-medium text-gray-700'
                      >
                        Dividend Income
                      </label>
                      <input
                        id='dividendIncome'
                        type='number'
                        name='additionalIncome.dividendIncome'
                        value={formData.additionalIncome.dividendIncome}
                        onChange={handleInputChange}
                        min='0'
                        step='0.01'
                        className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                      />
                    </div>
                    <div>
                      <label
                        htmlFor='businessIncome'
                        className='block text-sm font-medium text-gray-700'
                      >
                        Business Income
                      </label>
                      <input
                        id='businessIncome'
                        type='number'
                        name='additionalIncome.businessIncome'
                        value={formData.additionalIncome.businessIncome}
                        onChange={handleInputChange}
                        min='0'
                        step='0.01'
                        className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                      />
                    </div>
                    <div>
                      <label
                        htmlFor='rentalIncome'
                        className='block text-sm font-medium text-gray-700'
                      >
                        Rental Income
                      </label>
                      <input
                        id='rentalIncome'
                        type='number'
                        name='additionalIncome.rentalIncome'
                        value={formData.additionalIncome.rentalIncome}
                        onChange={handleInputChange}
                        min='0'
                        step='0.01'
                        className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                      />
                    </div>
                    <div>
                      <label
                        htmlFor='capitalGains'
                        className='block text-sm font-medium text-gray-700'
                      >
                        Capital Gains
                      </label>
                      <input
                        id='capitalGains'
                        type='number'
                        name='additionalIncome.capitalGains'
                        value={formData.additionalIncome.capitalGains}
                        onChange={handleInputChange}
                        step='0.01'
                        className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                      />
                    </div>
                    <div>
                      <label
                        htmlFor='unemploymentIncome'
                        className='block text-sm font-medium text-gray-700'
                      >
                        Unemployment Income
                      </label>
                      <input
                        id='unemploymentIncome'
                        type='number'
                        name='additionalIncome.unemploymentIncome'
                        value={formData.additionalIncome.unemploymentIncome}
                        onChange={handleInputChange}
                        min='0'
                        step='0.01'
                        className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                      />
                    </div>
                    <div>
                      <label
                        htmlFor='otherIncome'
                        className='block text-sm font-medium text-gray-700'
                      >
                        Other Income
                      </label>
                      <input
                        id='otherIncome'
                        type='number'
                        name='additionalIncome.otherIncome'
                        value={formData.additionalIncome.otherIncome}
                        onChange={handleInputChange}
                        step='0.01'
                        className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Deductions Tab */}
              {activeTab === 'deductions' && (
                <div className='space-y-6'>
                  <h3 className='text-lg font-medium text-gray-900 mb-4'>
                    Deductions
                  </h3>
                  <div className='space-y-4'>
                    <div className='flex items-center'>
                      <input
                        id='standardDeduction'
                        type='checkbox'
                        name='deductions.standardDeduction'
                        checked={formData.deductions.standardDeduction}
                        onChange={handleCheckboxChange}
                        className='h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded'
                      />
                      <label
                        htmlFor='standardDeduction'
                        className='ml-3 text-sm font-medium text-gray-700'
                      >
                        Use Standard Deduction
                      </label>
                    </div>

                    {!formData.deductions.standardDeduction && (
                      <div className='mt-4 space-y-4'>
                        <h4 className='text-md font-medium text-gray-700'>
                          Itemized Deductions
                        </h4>
                        <div className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
                          <div>
                            <label
                              htmlFor='medicalExpenses'
                              className='block text-sm font-medium text-gray-700'
                            >
                              Medical & Dental Expenses
                            </label>
                            <input
                              id='medicalExpenses'
                              type='number'
                              name='deductions.itemizedDeductions.medicalExpenses'
                              value={
                                formData.deductions.itemizedDeductions
                                  ?.medicalExpenses || 0
                              }
                              onChange={handleInputChange}
                              min='0'
                              step='0.01'
                              className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                            />
                          </div>
                          <div>
                            <label
                              htmlFor='stateTaxes'
                              className='block text-sm font-medium text-gray-700'
                            >
                              State & Local Taxes
                            </label>
                            <input
                              id='stateTaxes'
                              type='number'
                              name='deductions.itemizedDeductions.stateTaxes'
                              value={
                                formData.deductions.itemizedDeductions
                                  ?.stateTaxes || 0
                              }
                              onChange={handleInputChange}
                              min='0'
                              step='0.01'
                              className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                            />
                          </div>
                          <div>
                            <label
                              htmlFor='propertyTaxes'
                              className='block text-sm font-medium text-gray-700'
                            >
                              Property Taxes
                            </label>
                            <input
                              id='propertyTaxes'
                              type='number'
                              name='deductions.itemizedDeductions.propertyTaxes'
                              value={
                                formData.deductions.itemizedDeductions
                                  ?.propertyTaxes || 0
                              }
                              onChange={handleInputChange}
                              min='0'
                              step='0.01'
                              className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                            />
                          </div>
                          <div>
                            <label
                              htmlFor='mortgageInterest'
                              className='block text-sm font-medium text-gray-700'
                            >
                              Mortgage Interest
                            </label>
                            <input
                              id='mortgageInterest'
                              type='number'
                              name='deductions.itemizedDeductions.mortgageInterest'
                              value={
                                formData.deductions.itemizedDeductions
                                  ?.mortgageInterest || 0
                              }
                              onChange={handleInputChange}
                              min='0'
                              step='0.01'
                              className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                            />
                          </div>
                          <div>
                            <label
                              htmlFor='charitableDonations'
                              className='block text-sm font-medium text-gray-700'
                            >
                              Charitable Donations
                            </label>
                            <input
                              id='charitableDonations'
                              type='number'
                              name='deductions.itemizedDeductions.charitableDonations'
                              value={
                                formData.deductions.itemizedDeductions
                                  ?.charitableDonations || 0
                              }
                              onChange={handleInputChange}
                              min='0'
                              step='0.01'
                              className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                            />
                          </div>
                          <div>
                            <label
                              htmlFor='otherItemized'
                              className='block text-sm font-medium text-gray-700'
                            >
                              Other Itemized Deductions
                            </label>
                            <input
                              id='otherItemized'
                              type='number'
                              name='deductions.itemizedDeductions.otherItemized'
                              value={
                                formData.deductions.itemizedDeductions
                                  ?.otherItemized || 0
                              }
                              onChange={handleInputChange}
                              min='0'
                              step='0.01'
                              className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Credits Tab */}
              {activeTab === 'credits' && (
                <div className='space-y-6'>
                  <h3 className='text-lg font-medium text-gray-900 mb-4'>
                    Tax Credits
                  </h3>
                  <div className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
                    <div>
                      <label
                        htmlFor='childTaxCredit'
                        className='block text-sm font-medium text-gray-700'
                      >
                        Child Tax Credit
                      </label>
                      <input
                        id='childTaxCredit'
                        type='number'
                        name='credits.childTaxCredit'
                        value={formData.credits.childTaxCredit}
                        onChange={handleInputChange}
                        min='0'
                        step='0.01'
                        className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                      />
                    </div>
                    <div>
                      <label
                        htmlFor='earnedIncomeCredit'
                        className='block text-sm font-medium text-gray-700'
                      >
                        Earned Income Credit
                      </label>
                      <input
                        id='earnedIncomeCredit'
                        type='number'
                        name='credits.earnedIncomeCredit'
                        value={formData.credits.earnedIncomeCredit}
                        onChange={handleInputChange}
                        min='0'
                        step='0.01'
                        className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                      />
                    </div>
                    <div>
                      <label
                        htmlFor='otherCredits'
                        className='block text-sm font-medium text-gray-700'
                      >
                        Other Credits
                      </label>
                      <input
                        id='otherCredits'
                        type='number'
                        name='credits.otherCredits'
                        value={formData.credits.otherCredits}
                        onChange={handleInputChange}
                        min='0'
                        step='0.01'
                        className='mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm'
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Results Tab */}
              {activeTab === 'results' && calculations && (
                <div className='space-y-6'>
                  <h3 className='text-lg font-medium text-gray-900 mb-6'>
                    Tax Calculation Results
                  </h3>
                  <div className='bg-gray-50 p-6 rounded-lg'>
                    <dl className='grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2'>
                      <div>
                        <dt className='text-sm font-medium text-gray-500'>
                          Gross Income
                        </dt>
                        <dd className='mt-1 text-lg font-semibold text-gray-900'>
                          {formatCurrency(calculations.grossIncome)}
                        </dd>
                      </div>
                      <div>
                        <dt className='text-sm font-medium text-gray-500'>
                          Adjusted Gross Income
                        </dt>
                        <dd className='mt-1 text-lg font-semibold text-gray-900'>
                          {formatCurrency(calculations.adjustedGrossIncome)}
                        </dd>
                      </div>
                      <div>
                        <dt className='text-sm font-medium text-gray-500'>
                          Taxable Income
                        </dt>
                        <dd className='mt-1 text-lg font-semibold text-gray-900'>
                          {formatCurrency(calculations.taxableIncome)}
                        </dd>
                      </div>
                      <div>
                        <dt className='text-sm font-medium text-gray-500'>
                          Income Tax
                        </dt>
                        <dd className='mt-1 text-lg font-semibold text-gray-900'>
                          {formatCurrency(calculations.incomeTax)}
                        </dd>
                      </div>
                      <div>
                        <dt className='text-sm font-medium text-gray-500'>
                          Total Tax Credits
                        </dt>
                        <dd className='mt-1 text-lg font-semibold text-gray-900'>
                          {formatCurrency(calculations.totalTaxCredits)}
                        </dd>
                      </div>
                      <div>
                        <dt className='text-sm font-medium text-gray-500'>
                          Net Tax Owed
                        </dt>
                        <dd className='mt-1 text-lg font-semibold text-gray-900'>
                          {formatCurrency(calculations.netTax)}
                        </dd>
                      </div>
                      <div className='sm:col-span-2'>
                        <dt className='text-sm font-medium text-gray-500'>
                          Refund or Amount Owed
                        </dt>
                        <dd
                          className={`mt-1 text-2xl font-bold ${
                            calculations.refundOrOwed >= 0
                              ? 'text-green-600'
                              : 'text-red-600'
                          }`}
                        >
                          {calculations.refundOrOwed >= 0
                            ? `Refund: ${formatCurrency(calculations.refundOrOwed)}`
                            : `Owed: ${formatCurrency(Math.abs(calculations.refundOrOwed))}`}
                        </dd>
                      </div>
                      <div className='sm:col-span-2'>
                        <dt className='text-sm font-medium text-gray-500'>
                          Deduction Used
                        </dt>
                        <dd className='mt-1 text-lg font-semibold text-gray-900 capitalize'>
                          {calculations.deductionUsed} Deduction
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              )}

              {/* Form Actions */}
              <div className='mt-8 flex justify-end space-x-4'>
                {activeTab !== 'results' && (
                  <>
                    <Button
                      type='submit'
                      isLoading={isSaving}
                      disabled={isLoading}
                    >
                      Save & Continue
                    </Button>

                    {formData._id && (
                      <Button
                        type='button'
                        onClick={handleCalculate}
                        isLoading={isLoading}
                        disabled={isSaving}
                      >
                        Calculate Tax
                      </Button>
                    )}
                  </>
                )}

                {activeTab === 'results' && (
                  <Button
                    type='button'
                    onClick={() => setActiveTab('personal')}
                  >
                    Edit Return
                  </Button>
                )}
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};

export default TaxFormPage;
