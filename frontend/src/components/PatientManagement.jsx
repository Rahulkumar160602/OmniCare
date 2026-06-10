import axios from "axios";
import { FaIdCard, FaPhoneAlt, FaSearch, FaUser, FaUserPlus } from "react-icons/fa";
import { MdCake, MdWc } from "react-icons/md";

function PatientManagement({
  patientId,
  setPatientId,
  patient,
  setPatient,
  showCreateForm,
  setShowCreateForm,
  newPatient,
  setNewPatient
}) {
  const searchPatient = async () => {
    try {
      const res = await axios.get(`http://127.0.0.1:8000/patient/${patientId}`);

      if (res.data.exists) {
        setPatient(res.data.patient);
      } else {
        alert("Patient Not Found");
      }
    } catch (error) {
      console.log(error);
    }
  };

  const createPatient = async () => {
    try {
      const res = await axios.post("http://127.0.0.1:8000/patient/create", newPatient);

      setPatient({
        ...newPatient,
        patient_id: res.data.patient_id
      });

      alert(`Patient Created: ${res.data.patient_id}`);
      setShowCreateForm(false);
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <section className="patient-workspace">
      <div className="patient-section panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Patient</span>
            <h2>Patient Management</h2>
          </div>
          <FaIdCard />
        </div>

        <div className="patient-actions">
          <label className="input-field">
            <span>Patient ID</span>
            <input
              placeholder="Enter patient ID"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
            />
          </label>

          <button className="button button-primary" onClick={searchPatient}>
            <FaSearch />
            Search Patient
          </button>

          <button className="button button-muted" onClick={() => setShowCreateForm(true)}>
            <FaUserPlus />
            New Patient
          </button>
        </div>
      </div>

      {showCreateForm && (
        <div className="create-form panel">
          <div className="section-heading compact-heading">
            <div>
              <span className="eyebrow">New record</span>
              <h2>Create Patient</h2>
            </div>
            <FaUserPlus />
          </div>

          <div className="form-grid">
            <label className="input-field">
              <span>Name</span>
              <input
                placeholder="Full name"
                value={newPatient.name}
                onChange={(e) =>
                  setNewPatient({
                    ...newPatient,
                    name: e.target.value
                  })
                }
              />
            </label>

            <label className="input-field">
              <span>Age</span>
              <input
                placeholder="Age"
                value={newPatient.age}
                onChange={(e) =>
                  setNewPatient({
                    ...newPatient,
                    age: e.target.value
                  })
                }
              />
            </label>

            <label className="input-field">
              <span>Gender</span>
              <input
                placeholder="Gender"
                value={newPatient.gender}
                onChange={(e) =>
                  setNewPatient({
                    ...newPatient,
                    gender: e.target.value
                  })
                }
              />
            </label>

            <label className="input-field">
              <span>Phone</span>
              <input
                placeholder="Phone number"
                value={newPatient.phone}
                onChange={(e) =>
                  setNewPatient({
                    ...newPatient,
                    phone: e.target.value
                  })
                }
              />
            </label>
          </div>

          <button className="button button-success" onClick={createPatient}>
            <FaUserPlus />
            Create Patient
          </button>
        </div>
      )}

      {patient && (
        <aside className="patient-card panel">
          <div className="patient-avatar">
            <FaUser />
          </div>

          <div>
            <span className="eyebrow">Patient Profile</span>
            <h3>{patient.name}</h3>
          </div>

          <div className="profile-grid">
            <p>
              <FaIdCard />
              <span>ID</span>
              <strong>{patient.patient_id}</strong>
            </p>
            <p>
              <MdCake />
              <span>Age</span>
              <strong>{patient.age}</strong>
            </p>
            <p>
              <MdWc />
              <span>Gender</span>
              <strong>{patient.gender}</strong>
            </p>
            <p>
              <FaPhoneAlt />
              <span>Phone</span>
              <strong>{patient.phone}</strong>
            </p>
          </div>
        </aside>
      )}
    </section>
  );
}

export default PatientManagement;
