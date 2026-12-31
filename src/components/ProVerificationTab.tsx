import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Upload,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Trash2,
  FileCheck2,
  IdCard,
} from 'lucide-react';
import { api } from '../lib/api';
import type { ProProfile } from '../types';

export function ProVerificationTab({
  pro,
  onSubmitted,
}: {
  pro: ProProfile;
  onSubmitted: () => Promise<void>;
}) {
  const [licenseNumber, setLicenseNumber] = useState(pro.license_number || '');
  const [businessReg, setBusinessReg] = useState(pro.business_registration || '');
  const [insuranceProvider, setInsuranceProvider] = useState(pro.insurance_provider || '');
  const [insurancePolicy, setInsurancePolicy] = useState(pro.insurance_policy || '');

  const [idDocData, setIdDocData] = useState('');
  const [idDocName, setIdDocName] = useState('');
  const [licenseDocData, setLicenseDocData] = useState('');
  const [licenseDocName, setLicenseDocName] = useState('');
  const [insuranceDocData, setInsuranceDocData] = useState('');
  const [insuranceDocName, setInsuranceDocName] = useState('');

  const [liabilityAccepted, setLiabilityAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const readFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    setData: (v: string) => void,
    setName: (v: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Each uploaded image must be under 6MB.');
      return;
    }
    setError('');
    setName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setData(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!liabilityAccepted) {
      setError('Please check the box confirming sole responsibility before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      await api('/api/pros/me/verification', {
        method: 'POST',
        body: JSON.stringify({
          license_number: licenseNumber,
          business_registration: businessReg,
          insurance_provider: insuranceProvider,
          insurance_policy: insurancePolicy,
          idDocData: idDocData || undefined,
          licenseDocData: licenseDocData || undefined,
          insuranceDocData: insuranceDocData || undefined,
          liabilityAccepted: true,
        }),
      });
      await onSubmitted();
      setIdDocData('');
      setIdDocName('');
      setLicenseDocData('');
      setLicenseDocName('');
      setInsuranceDocData('');
      setInsuranceDocName('');
      setSuccess(
        'Documents submitted for manual verification! Your Government ID photo will be permanently deleted as soon as our team completes the review.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit verification documents.');
    } finally {
      setSubmitting(false);
    }
  };

  const status = pro.verification_status || (pro.verified ? 'verified' : 'pending');

  return (
    <div className="max-w-3xl space-y-6">
      {/* Status Banner */}
      <div
        className={`rounded-2xl p-5 border flex items-start gap-3.5 ${
          status === 'verified'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : status === 'rejected'
            ? 'bg-red-50 border-red-200 text-red-900'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        {status === 'verified' ? (
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
        ) : status === 'rejected' ? (
          <AlertTriangle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
        ) : (
          <Clock className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
        )}
        <div className="text-sm">
          <div className="font-display font-bold text-base">
            {status === 'verified'
              ? 'Manually Verified Pro'
              : status === 'rejected'
              ? 'Additional Documents Needed'
              : 'Pending Manual Verification'}
          </div>
          <p className="text-xs mt-1 leading-relaxed">
            {status === 'verified'
              ? 'Your identity and business documents were manually reviewed. Your Government ID photo has been permanently deleted from our servers.'
              : pro.vetting_notes ||
                'Submit your Government ID and trade/insurance documents below. Our team reviews submissions manually and deletes your ID photo immediately upon verification.'}
          </p>
        </div>
      </div>

      {/* Zero-Retention ID Privacy Box */}
      <div className="rounded-2xl bg-slate-900 text-slate-200 p-4 text-xs flex items-start gap-3">
        <Trash2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-white">Zero-Retention ID Policy:</strong> Your Government ID photo
          is used solely for one-time manual identity verification. The moment an administrator
          approves or rejects your submission, the ID image file is{' '}
          <strong className="text-emerald-300">permanently deleted</strong> from our server and
          database.
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6"
      >
        <div>
          <h2 className="font-display text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            Submit Documents for Manual Verification
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Upload your documents below to submit or re-submit for manual review.
          </p>
        </div>

        {/* 1. Government ID */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <IdCard className="w-4 h-4 text-blue-600" /> 1. Government-Issued Photo ID
            </div>
            {pro.id_verified_at && !pro.id_doc_url ? (
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                Verified & Purged
              </span>
            ) : pro.id_doc_url ? (
              <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                Uploaded — Awaiting Review
              </span>
            ) : null}
          </div>
          <p className="text-xs text-slate-500">
            Driver's license or passport (Canada/USA). Deleted automatically right after review.
          </p>
          <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 bg-white text-xs font-semibold text-slate-700 cursor-pointer">
            <Upload className="w-4 h-4" />
            {idDocName || 'Upload Government ID Photo (JPG, PNG, WEBP)'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => readFile(e, setIdDocData, setIdDocName)}
              className="hidden"
            />
          </label>
        </div>

        {/* 2. Trade License & Registration */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <FileCheck2 className="w-4 h-4 text-blue-600" /> 2. Trade License & Business Registration
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              placeholder="Trade / Contractor License # (if applicable)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
            />
            <input
              type="text"
              value={businessReg}
              onChange={(e) => setBusinessReg(e.target.value)}
              placeholder="Canada BN / US EIN (optional)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
            />
          </div>
          <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 bg-white text-xs font-semibold text-slate-700 cursor-pointer">
            <Upload className="w-4 h-4" />
            {licenseDocName ||
              (pro.vetting_doc_url
                ? 'Replace Trade License Photo (already on file)'
                : 'Upload Trade License / Certification Photo (optional)')}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => readFile(e, setLicenseDocData, setLicenseDocName)}
              className="hidden"
            />
          </label>
        </div>

        {/* 3. Liability Insurance */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-blue-600" /> 3. Proof of Liability Insurance (COI)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={insuranceProvider}
              onChange={(e) => setInsuranceProvider(e.target.value)}
              placeholder="Insurance Provider (e.g. Intact, Hiscox)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
            />
            <input
              type="text"
              value={insurancePolicy}
              onChange={(e) => setInsurancePolicy(e.target.value)}
              placeholder="Policy Number"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
            />
          </div>
          <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 bg-white text-xs font-semibold text-slate-700 cursor-pointer">
            <Upload className="w-4 h-4" />
            {insuranceDocName ||
              (pro.insurance_doc_url
                ? 'Replace Insurance COI Photo (already on file)'
                : 'Upload Certificate of Insurance Photo (optional)')}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => readFile(e, setInsuranceDocData, setInsuranceDocName)}
              className="hidden"
            />
          </label>
        </div>

        {/* Sole Responsibility & Release Checkbox */}
        <label className="flex items-start gap-2.5 p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            required
            checked={liabilityAccepted}
            onChange={(e) => setLiabilityAccepted(e.target.checked)}
            className="mt-0.5 rounded border-slate-300"
          />
          <span>
            I certify that all submitted information and documents are genuine. I acknowledge that{' '}
            <strong>ContiList.com is solely a neutral lead-matching platform and holds zero
            responsibility or liability</strong> for my work, safety, licensing, insurance validity,
            contracts, or customer disputes. I assume 100% legal responsibility for my services and
            agree to the{' '}
            <Link to="/terms" className="text-blue-700 font-semibold underline">
              Terms & Conditions
            </Link>
            .
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm cursor-pointer"
        >
          {submitting ? 'Submitting...' : 'Submit Documents for Manual Verification'}
        </button>
      </form>
    </div>
  );
}
