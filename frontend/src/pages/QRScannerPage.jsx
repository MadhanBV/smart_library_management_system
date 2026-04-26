import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { useNavigate } from "react-router-dom";
import CardContainer from "../components/CardContainer";
import Button from "../components/Button";

export default function QRScannerPage() {
  const navigate = useNavigate();
  const scannerRef = useRef(null);
  const [status, setStatus] = useState("Initializing camera...");
  const [statusType, setStatusType] = useState("loading"); // loading, success, error, info

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "qr-reader",
      {
        fps: 10,
        qrbox: { width: 220, height: 220 },
        rememberLastUsedCamera: false,
        showTorchButtonIfSupported: false,
        showZoomSliderIfSupported: false,
      },
      false
    );

    const handleScanSuccess = (decodedText) => {
      const result = decodedText.trim().toUpperCase();
      setStatusType("success");
      setStatus(`✓ Detected: ${result}`);
      scanner.clear().finally(() => {
        if (result === "ENTRY") {
          navigate("/enter");
        } else if (result === "EXIT") {
          navigate("/exit");
        } else {
          setStatusType("error");
          setStatus("❌ Please scan a valid ENTRY or EXIT QR code.");
        }
      });
    };

    const handleScanFailure = () => {};

    scanner.render(handleScanSuccess, handleScanFailure);
    scannerRef.current = scanner;
    setStatus("📷 Point camera at QR code to begin");
    setStatusType("info");

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
      }
    };
  }, [navigate]);

  const getStatusColor = () => {
    switch (statusType) {
      case "success":
        return "text-green-600 bg-green-50";
      case "error":
        return "text-red-600 bg-red-50";
      case "loading":
        return "text-blue-600 bg-blue-50";
      default:
        return "text-slate-600 bg-slate-50";
    }
  };

  return (
    <CardContainer
      title="QR Code Scanner"
      description="Scan the QR code to check in or check out"
    >
      <div className="space-y-4">
        {/* Camera Preview */}
        <div className="rounded-xl overflow-hidden border-2 border-slate-200 bg-slate-50 shadow-soft">
          <div id="qr-reader" className="w-full" />
        </div>

        {/* Status Message */}
        <div className={`p-4 rounded-lg text-sm font-medium ${getStatusColor()}`}>
          {status}
        </div>

        {/* Divider */}
        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-300"></div>
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-2 bg-white text-slate-500 font-medium">
              Camera not working?
            </span>
          </div>
        </div>

        {/* Manual Entry Button */}
        <Button 
          variant="secondary"
          onClick={() => navigate("/enter")}
          className="flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Enter Details Manually
        </Button>

        {/* Home Button */}
        <Button 
          variant="secondary" 
          size="sm"
          onClick={() => navigate("/")}
          className="text-sm"
        >
          ← Back to Home
        </Button>
      </div>
    </CardContainer>
  );
}