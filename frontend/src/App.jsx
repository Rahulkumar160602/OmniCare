import { useRef, useState } from "react";
import axios from "axios";
import {
  FaBrain,
  FaCheckCircle,
  FaClipboardCheck,
  FaFileMedicalAlt,
  FaGlobeAsia,
  FaHeartbeat,
  FaMicrophone,
  FaNotesMedical,
  FaRegClipboard,
  FaShieldAlt,
  FaStop,
  FaUserMd
} from "react-icons/fa";
import { MdAutoAwesome, MdOutlineRecordVoiceOver, MdVerified } from "react-icons/md";

import "./App.css";
import PatientManagement from "./components/PatientManagement";

function App() {
  const [conversation, setConversation] = useState("");
  const [loading, setLoading] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [language, setLanguage] = useState("");
  const [patientId, setPatientId] = useState("");
  const [patient, setPatient] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: "",
    age: "",
    gender: "",
    phone: ""
  });

  const [soap, setSoap] = useState("");
  const [insights, setInsights] = useState("");
  const [validation, setValidation] = useState("");
  const [consultationId, setConsultationId] = useState(null);
  const [finalReport, setFinalReport] = useState("");

  const [doctorDiagnosis, setDoctorDiagnosis] = useState("");
  const [doctorPrescription, setDoctorPrescription] = useState("");
  const [doctorNotes, setDoctorNotes] = useState("");

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const startRecording = async () => {
    if (!patient) {
      alert("Please select a patient first");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        chunksRef.current.push(event.data);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error(error);
      alert("Microphone access denied");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current.stop();

    mediaRecorderRef.current.onstop = () => {
      const blob = new Blob(chunksRef.current, {
        type: "audio/webm"
      });

      setAudioBlob(blob);
      setIsRecording(false);
    };
  };

  const transcribeAudio = async () => {
    try {
      if (!audioBlob) {
        alert("Please record audio first");
        return;
      }

      setTranscribing(true);

      const formData = new FormData();
      formData.append("file", audioBlob, "recording.webm");

      const res = await axios.post("http://127.0.0.1:8000/transcribe", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });

      const transcript = res.data.transcript || "";
      const detectedLanguage = res.data.language || "";
      const speakers = res.data.speakers || [];

      setLanguage(detectedLanguage);

      let formattedConversation = "";

      if (speakers && speakers.length > 0) {
        speakers.forEach((speaker) => {
          formattedConversation += `Speaker ${speaker.speaker_id}: ${speaker.transcript}\n\n`;
        });
      } else {
        formattedConversation = transcript;
      }

      setConversation(formattedConversation);
    } catch (error) {
      console.error(error);
      alert("Transcription failed");
    } finally {
      setTranscribing(false);
    }
  };

  const generateReport = async () => {
    try {
      if (!patient) {
        alert("Please select a patient first");
        return;
      }

      if (!conversation.trim()) {
        alert("Please enter conversation");
        return;
      }

      setLoading(true);

      const res = await axios.post("http://127.0.0.1:8000/generate", {
        patient_id: patient.patient_id,
        conversation
      });

      setConsultationId(res.data.consultation_id);
      setSoap(res.data.soap || "");
      setInsights(res.data.insights || "");
      setValidation(res.data.validation || "");
    } catch (error) {
      console.error(error);
      alert("Backend Error");
    } finally {
      setLoading(false);
    }
  };

  const finalizeReport = async () => {
    try {
      if (!consultationId) {
        alert("Generate Clinical Note First");
        return;
      }

      const res = await axios.post("http://127.0.0.1:8000/finalize-report", {
        consultation_id: consultationId,
        doctor_diagnosis: doctorDiagnosis,
        doctor_prescription: doctorPrescription,
        doctor_notes: doctorNotes
      });

      setFinalReport(res.data.final_report);
      alert("Final Report Generated");
    } catch (error) {
      console.error(error);
      alert("Finalize Failed");
    }
  };

  const generatedCount = [soap, insights, validation, finalReport].filter(Boolean).length;
  const hasDraft = Boolean(soap || insights || validation);
  const workflowSteps = [
    {
      label: "Patient",
      detail: patient ? patient.name : "Select patient",
      active: Boolean(patient)
    },
    {
      label: "Capture",
      detail: conversation.trim() ? "Conversation ready" : audioBlob ? "Audio ready" : "Awaiting input",
      active: Boolean(conversation.trim() || audioBlob)
    },
    {
      label: "Generate",
      detail: hasDraft ? "Clinical draft ready" : "Run AI note",
      active: hasDraft
    },
    {
      label: "Finalize",
      detail: finalReport ? "Report complete" : "Doctor review",
      active: Boolean(finalReport)
    }
  ];

  const outputCards = [
    {
      title: "SOAP Note",
      icon: <FaClipboardCheck />,
      value: soap,
      tone: "blue"
    },
    {
      title: "AI Clinical Insights",
      icon: <FaBrain />,
      value: insights,
      tone: "teal"
    },
    {
      title: "Validation Report",
      icon: <FaShieldAlt />,
      value: validation,
      tone: "amber"
    },
    {
      title: "Final Clinical Report",
      icon: <FaFileMedicalAlt />,
      value: finalReport,
      tone: "green"
    }
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-icon">
            <FaNotesMedical />
          </div>
          <div>
            <strong>ClarityNote AI</strong>
            <span>Clinical Documentation Workspace</span>
          </div>
        </div>

        <div className="topbar-status">
          <span className={patient ? "status-dot online" : "status-dot"} />
          <p>{patient ? `Working with ${patient.name}` : "No active patient"}</p>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">AI-assisted consultation desk</span>
          <h1>Turn doctor-patient conversations into structured clinical reports.</h1>
          <p>
            Record, transcribe, generate SOAP documentation, review clinical insights,
            and finalize the doctor-approved report in one focused workspace.
          </p>
        </div>

        <aside className="hero-panel">
          <div className="hero-panel-header">
            <div className="hero-panel-icon">
              <FaUserMd />
            </div>
            <div>
              <span>Active consultation</span>
              <strong>{consultationId ? `#${consultationId}` : "Draft mode"}</strong>
            </div>
          </div>

          <div className="hero-metrics">
            <div>
              <FaHeartbeat />
              <span>Patient</span>
              <strong>{patient ? patient.name : "Pending"}</strong>
            </div>
            <div>
              <MdVerified />
              <span>Outputs</span>
              <strong>{generatedCount}/4</strong>
            </div>
          </div>
        </aside>
      </section>

      <section className="workflow-strip" aria-label="Workflow progress">
        {workflowSteps.map((step, index) => (
          <div className={step.active ? "workflow-step active" : "workflow-step"} key={step.label}>
            <span>{index + 1}</span>
            <div>
              <strong>{step.label}</strong>
              <p>{step.detail}</p>
            </div>
          </div>
        ))}
      </section>

      <PatientManagement
        patientId={patientId}
        setPatientId={setPatientId}
        patient={patient}
        setPatient={setPatient}
        showCreateForm={showCreateForm}
        setShowCreateForm={setShowCreateForm}
        newPatient={newPatient}
        setNewPatient={setNewPatient}
      />

      <main className="workspace-grid">
        <section className="panel capture-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Step 1</span>
              <h2>Conversation Capture</h2>
            </div>
            <MdOutlineRecordVoiceOver />
          </div>

          <div className="record-section">
            {!isRecording ? (
              <button className="button button-primary" onClick={startRecording}>
                <FaMicrophone />
                Start Recording
              </button>
            ) : (
              <button className="button button-danger" onClick={stopRecording}>
                <FaStop />
                Stop Recording
              </button>
            )}
          </div>

          {audioBlob && (
            <div className="audio-info status-card success">
              <p>
                <FaCheckCircle />
                Recording saved successfully
              </p>

              <button className="button button-success" onClick={transcribeAudio}>
                <FaRegClipboard />
                {transcribing ? "Transcribing..." : "Convert To Text"}
              </button>
            </div>
          )}

          {language && (
            <div className="language-pill">
              <FaGlobeAsia />
              <strong>Detected Language:</strong>
              <span>{language}</span>
            </div>
          )}

          <textarea
            className="conversation-box"
            placeholder="Paste or review the doctor-patient conversation here..."
            value={conversation}
            onChange={(e) => setConversation(e.target.value)}
          />

          <button className="button button-accent wide-action" onClick={generateReport}>
            <MdAutoAwesome />
            {loading ? "Generating..." : "Generate Clinical Note"}
          </button>
        </section>

        <section className="panel doctor-review">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Step 3</span>
              <h2>Doctor Review</h2>
            </div>
            <FaFileMedicalAlt />
          </div>

          <textarea
            className="review-input"
            placeholder="Final diagnosis"
            value={doctorDiagnosis}
            onChange={(e) => setDoctorDiagnosis(e.target.value)}
          />

          <textarea
            className="review-input"
            placeholder="Prescription"
            value={doctorPrescription}
            onChange={(e) => setDoctorPrescription(e.target.value)}
          />

          <textarea
            className="review-input"
            placeholder="Doctor notes"
            value={doctorNotes}
            onChange={(e) => setDoctorNotes(e.target.value)}
          />

          <button className="button button-primary wide-action" onClick={finalizeReport}>
            <FaFileMedicalAlt />
            Finalize Report
          </button>
        </section>
      </main>

      <section className="results-section">
        <div className="section-heading results-heading">
          <div>
            <span className="eyebrow">Step 2</span>
            <h2>Generated Clinical Output</h2>
          </div>
          <span className="output-count">{generatedCount} ready</span>
        </div>

        {!generatedCount && (
          <div className="empty-state">
            <MdAutoAwesome />
            <strong>Ready for generated notes</strong>
            <p>SOAP notes, insights, validation checks, and final reports will appear here.</p>
          </div>
        )}

        <div className="results-grid">
          {outputCards.map((item) =>
            item.value ? (
              <article className={`result result-${item.tone}`} key={item.title}>
                <div className="result-title">
                  <span>{item.icon}</span>
                  <h2>{item.title}</h2>
                </div>
                <pre>{item.value}</pre>
              </article>
            ) : null
          )}
        </div>
      </section>
    </div>
  );
}

export default App;
