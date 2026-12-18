import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  HelpCircle,
  QrCode,
  Download,
  Award,
  Building2,
  Calendar,
  FileText,
  Camera,
  Upload,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import QRCode from 'qrcode';
import { Html5Qrcode } from 'html5-qrcode';
import { verifyApi, mediaUrls } from '../api/endpoints.js';
import { LoadingSkeleton } from '../components/StateViews.jsx';

export default function VerifyPage() {
  const { certificateId: routeCertId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [inputId, setInputId] = useState(routeCertId || '');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [scannerOpen, setScannerOpen] = useState(searchParams.get('scan') === '1');
  const [scanError, setScanError] = useState('');
  const scannerRef = useRef(null);

  const runVerification = async (idToVerify, method = 'ID_LOOKUP') => {
    const clean = String(idToVerify || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setErrorMsg('');
    setData(null);
    try {
      const res = await verifyApi.verify(clean, method);
      setData(res);
      if (res.verifyUrl) {
        QRCode.toDataURL(res.verifyUrl, { width: 160, margin: 1 })
          .then(setQrDataUrl)
          .catch(() => {});
      }
    } catch (err) {
      if (err.response?.status === 404) {
        setData(err.response.data);
      } else {
        setErrorMsg(err.response?.data?.message || 'Unable to verify certificate right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeCertId) {
      setInputId(routeCertId);
      runVerification(routeCertId, 'QR_SCAN');
    }
  }, [routeCertId]);

  useEffect(() => {
    let qrInstance = null;
    if (!scannerOpen) return undefined;

    const startCamera = async () => {
      setScanError('');
      try {
        qrInstance = new Html5Qrcode('qr-reader-region');
        scannerRef.current = qrInstance;
        await qrInstance.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            const match = decodedText.match(/TSC-\d{4}-\d{4,}/i);
            const id = match ? match[0].toUpperCase() : decodedText.trim();
            setScannerOpen(false);
            setInputId(id);
            navigate(`/verify/${encodeURIComponent(id)}`);
          },
          () => {}
        );
      } catch {
        setScanError('Camera unavailable or permission denied. You can upload a QR image below or enter the Certificate ID manually.');
      }
    };

    startCamera();

    return () => {
      if (qrInstance && qrInstance.isScanning) {
        qrInstance.stop().catch(() => {});
      }
    };
  }, [scannerOpen, navigate]);

  const handleQrImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError('');
    try {
      const html5Qr = new Html5Qrcode('qr-file-hidden');
      const decoded = await html5Qr.scanFile(file, false);
      const match = decoded.match(/TSC-\d{4}-\d{4,}/i);
      const id = match ? match[0].toUpperCase() : decoded.trim();
      setInputId(id);
      navigate(`/verify/${encodeURIComponent(id)}`);
    } catch {
      setScanError('Could not read a valid TradeSkill QR code from that image.');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = inputId.trim().toUpperCase();
    if (!clean) return;
    if (clean === routeCertId?.toUpperCase()) {
      runVerification(clean, 'ID_LOOKUP');
    } else {
      navigate(`/verify/${encodeURIComponent(clean)}`);
    }
  };

  const statusBanner = () => {
    if (!data) return null;
    if (data.result === 'VALID') {
      return (
        <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <div className="inline-flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-extrabold tracking-wide">
                  VALID CERTIFICATE
                </span>
                <span className="text-xs font-semibold text-emerald-800">HMAC Signature Verified</span>
              </div>
              <p className="text-sm text-emerald-900 mt-1.5 font-medium">{data.message}</p>
            </div>
          </div>
          <a
            href={mediaUrls.certificatePdf(data.certificate.certificateId)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shrink-0"
          >
            <Download className="w-4 h-4" /> Download PDF
          </a>
        </div>
      );
    }

    if (data.result === 'REVOKED' || data.result === 'TAMPERED') {
      return (
        <div className="p-5 rounded-2xl bg-red-50 border-2 border-red-500 flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
            <XCircle className="w-7 h-7" />
          </div>
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white text-xs font-extrabold tracking-wide">
              {data.result === 'TAMPERED' ? 'TAMPERED / INVALID SIGNATURE' : 'REVOKED CERTIFICATE'}
            </span>
            <p className="text-sm text-red-900 mt-1.5 font-semibold">{data.message}</p>
          </div>
        </div>
      );
    }

    return (
      <div className="p-5 rounded-2xl bg-slate-100 border-2 border-slate-300 flex items-start gap-3.5">
        <div className="w-12 h-12 rounded-xl bg-slate-700 text-white flex items-center justify-center shrink-0">
          <HelpCircle className="w-7 h-7" />
        </div>
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-700 text-white text-xs font-extrabold tracking-wide">
            NOT FOUND
          </span>
          <p className="text-sm text-slate-800 mt-1.5 font-medium">{data.message}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 w-full space-y-7">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Public Certificate Verification
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Verify authenticity instantly by Certificate ID or QR scan — no account required.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setScannerOpen((s) => !s)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 text-sm font-semibold cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              {scannerOpen ? 'Close Camera' : 'Scan QR Camera'}
            </button>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200 text-sm font-semibold cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload QR Image
              <input type="file" accept="image/*" className="hidden" onChange={handleQrImageUpload} />
            </label>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              placeholder="Enter Certificate ID (e.g. TSC-2026-000001)"
              aria-label="Certificate ID lookup"
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-700 font-mono text-sm sm:text-base"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-blue-900 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            Verify Authenticity
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-semibold">Quick Try:</span>
          {['TSC-2026-000001', 'TSC-2026-000002', 'TSC-2026-000005', 'TSC-2026-999999'].map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setInputId(id);
                navigate(`/verify/${id}`);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-mono text-slate-800 cursor-pointer"
            >
              {id}
            </button>
          ))}
        </div>

        <div id="qr-file-hidden" className="hidden" />
        {scannerOpen && (
          <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2">
            <p className="text-xs text-slate-300">Point your device camera at a TradeSkill certificate QR code:</p>
            <div id="qr-reader-region" className="max-w-sm mx-auto rounded-lg overflow-hidden" />
          </div>
        )}
        {scanError && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
            {scanError}
          </p>
        )}
      </div>

      {loading && <LoadingSkeleton rows={3} />}
      {errorMsg && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {errorMsg}
        </div>
      )}

      {data && (
        <div className="space-y-5">
          {statusBanner()}

          {data.certificate && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-wider text-amber-300 font-bold">
                    Official Credential Record
                  </p>
                  <p className="text-lg font-mono font-bold mt-0.5">{data.certificate.certificateId}</p>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-white/10 text-blue-100">
                  Verified {data.certificate.verificationCount} times
                </span>
              </div>

              <div className="p-6 grid md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-8 space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-xs text-slate-500">Certificate Holder</p>
                      <p className="text-base font-bold text-slate-900 mt-0.5">{data.certificate.studentName}</p>
                      {data.certificate.enrollmentNumber && (
                        <p className="text-xs font-mono text-slate-500 mt-0.5">
                          Enrollment: {data.certificate.enrollmentNumber}
                        </p>
                      )}
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-xs text-slate-500">Trade Specialization</p>
                      <p className="text-base font-bold text-blue-900 mt-0.5">{data.certificate.tradeName}</p>
                      <p className="text-xs text-emerald-700 font-semibold mt-0.5">
                        NSQF Level {data.certificate.nsqfLevel} · Grade {data.certificate.grade} ({data.certificate.assessmentScore}%)
                      </p>
                    </div>
                  </div>

                  {data.institute && (
                    <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 flex items-start gap-3.5">
                      <img
                        src={mediaUrls.instituteLogo(data.institute._id)}
                        alt={data.institute.name}
                        className="w-12 h-12 rounded-xl object-cover border border-blue-200 bg-white shrink-0"
                      />
                      <div>
                        <p className="text-xs font-semibold text-blue-800 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5" /> Issuing Institute ({data.institute.status})
                        </p>
                        <p className="font-bold text-slate-900">{data.institute.name}</p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Code: <span className="font-mono">{data.institute.registrationCode}</span> · {data.institute.instituteType} · {data.institute.city}, {data.institute.state}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3 text-xs text-slate-600">
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <Calendar className="w-4 h-4 text-slate-500" />
                      <span>
                        Issue Date:{' '}
                        <strong className="text-slate-900">
                          {new Date(data.certificate.issueDate).toISOString().slice(0, 10)}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <FileText className="w-4 h-4 text-slate-500" />
                      <span className="font-mono truncate">
                        HMAC: {data.certificate.signaturePreview}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right QR + Badge Actions */}
                <div className="md:col-span-4 flex flex-col items-center text-center p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Verification QR" className="w-36 h-36 rounded-xl border border-slate-200 bg-white p-1.5" />
                  ) : (
                    <QrCode className="w-24 h-24 text-slate-400" />
                  )}
                  <p className="text-xs text-slate-500">Permanent Public Verification QR</p>
                  {data.badge?.badgeCode && (
                    <Link
                      to={`/badges/${data.badge.badgeCode}`}
                      className="w-full py-2.5 px-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <Award className="w-4 h-4 text-amber-300" />
                      View Digital Badge
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
