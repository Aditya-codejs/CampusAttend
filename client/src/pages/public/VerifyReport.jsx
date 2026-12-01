import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { leaveAPI } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ShieldCheck, AlertCircle, ArrowLeft, Calendar, User, BookOpen } from 'lucide-react';
import { format } from 'date-fns';

const VerifyReport = () => {
  const { code } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchVerification = async () => {
      try {
        setLoading(true);
        const res = await leaveAPI.verify(code);
        setData(res.data.data);
      } catch (err) {
        setError(err.response?.data?.error || 'Verification code not found or expired.');
      } finally {
        setLoading(false);
      }
    };
    if (code) {
      fetchVerification();
    }
  }, [code]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="h-14 w-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg">
            <ShieldCheck className="h-8 w-8" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-3xl font-extrabold text-gray-900 tracking-tight">
          CampusAttend Verification
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Official document & leave authenticity check
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg px-4">
        <div className="bg-white py-8 px-6 shadow-xl rounded-2xl sm:px-10 border border-gray-100">
          {loading ? (
            <div className="py-12">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <div className="text-center py-6">
              <div className="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-red-100 text-red-600 mb-4">
                <AlertCircle className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-medium text-gray-900">Verification Failed</h3>
              <p className="mt-2 text-sm text-red-600">{error}</p>
              <div className="mt-6">
                <Link
                  to="/"
                  className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-500"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" /> Return to CampusAttend Home
                </Link>
              </div>
            </div>
          ) : data ? (
            <div className="space-y-6">
              <div className="border-b border-gray-200 pb-4 flex items-center justify-between">
                <div>
                  <span className="text-xs uppercase font-bold text-gray-400 tracking-wider">Verification Code</span>
                  <p className="font-mono text-lg font-semibold text-gray-900">{data.reportCode}</p>
                </div>
                <div>
                  <StatusBadge status={data.status} />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <User className="h-5 w-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-500 font-medium">Student (Masked)</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {data.studentName} ({data.rollNumber})
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <BookOpen className="h-5 w-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-500 font-medium">Subject</p>
                    <p className="text-sm font-semibold text-gray-900">{data.subject}</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Calendar className="h-5 w-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-500 font-medium">Leave Duration</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {data.fromDate ? format(new Date(data.fromDate), 'dd MMM yyyy') : 'N/A'} -{' '}
                      {data.toDate ? format(new Date(data.toDate), 'dd MMM yyyy') : 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Calendar className="h-5 w-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-500 font-medium">Recorded On</p>
                    <p className="text-sm text-gray-700">
                      {data.createdAt ? format(new Date(data.createdAt), 'dd MMM yyyy, hh:mm a') : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-800 flex items-center">
                <ShieldCheck className="h-4 w-4 mr-2 text-emerald-600 flex-shrink-0" />
                <span>This document record is authentic and verified directly by the university registry.</span>
              </div>

              <div className="pt-2 text-center">
                <Link
                  to="/"
                  className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-500"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" /> Go to CampusAttend Home
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default VerifyReport;

