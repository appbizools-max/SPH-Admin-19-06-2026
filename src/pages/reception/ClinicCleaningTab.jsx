import React, { useState, useEffect } from 'react';
import { db, storage } from '../../firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Camera, Upload, AlertCircle, CheckCircle2, Image as ImageIcon, X } from 'lucide-react';

const ClinicCleaningTab = ({ userData }) => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [todayPhotos, setTodayPhotos] = useState([]);
  const [loadingToday, setLoadingToday] = useState(true);

  const getTodayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const todayStr = getTodayStr();
  const isThursday = new Date().getDay() === 4;

  useEffect(() => {
    const fetchTodayPhotos = async () => {
      setLoadingToday(true);
      try {
        const q = query(
          collection(db, 'clinic_cleaning_photos'),
          where('branchName', '==', userData?.branchName || 'Unknown'),
          where('date', '==', todayStr)
        );
        const snap = await getDocs(q);
        if (!snap.empty) {
          const docData = snap.docs[0].data();
          setTodayPhotos(docData.photoUrls || []);
        }
      } catch (err) {
        console.error("Error fetching today's photos:", err);
      } finally {
        setLoadingToday(false);
      }
    };
    if (userData?.branchName) {
      fetchTodayPhotos();
    } else {
      setLoadingToday(false);
    }
  }, [userData, todayStr]);

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(f => f.type.startsWith('image/'));
    if (validFiles.length !== files.length) {
      setErrorMsg('Only image files are allowed.');
      setTimeout(() => setErrorMsg(''), 4000);
    }
    setSelectedFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setErrorMsg('Please select at least one photo.');
      setTimeout(() => setErrorMsg(''), 3000);
      return;
    }

    setUploading(true);
    setErrorMsg('');
    try {
      const branchId = userData?.branchId || 'unknown_branch';
      const branchName = userData?.branchName || 'Unknown';
      const uploadedUrls = [];

      // Upload each file
      for (const file of selectedFiles) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const storageRef = ref(storage, `cleaning_photos/${branchId}/${todayStr}/${fileName}`);
        
        const snapshot = await uploadBytes(storageRef, file);
        const url = await getDownloadURL(snapshot.ref);
        uploadedUrls.push(url);
      }

      // Check if a document for today already exists
      const q = query(
        collection(db, 'clinic_cleaning_photos'),
        where('branchName', '==', branchName),
        where('date', '==', todayStr)
      );
      const snap = await getDocs(q);
      
      let allUrls = [...uploadedUrls];
      if (!snap.empty) {
        // Update existing document instead of creating a new one
        const existingDoc = snap.docs[0];
        const existingUrls = existingDoc.data().photoUrls || [];
        allUrls = [...existingUrls, ...uploadedUrls];
        // Wait, to keep it simple we can just append if we wanted, 
        // but let's just create a new document for each upload session or merge them.
        // The prompt says "create a document". Let's just create a new one to keep track of who uploaded what.
      }

      await addDoc(collection(db, 'clinic_cleaning_photos'), {
        branchName: branchName,
        branchId: branchId,
        uploadedBy: userData?.uid || 'unknown',
        uploadedByName: userData?.name || 'Unknown Staff',
        date: todayStr,
        photoUrls: uploadedUrls,
        createdAt: serverTimestamp()
      });

      // Send notification to HR
      await addDoc(collection(db, 'notifications'), {
        targetRole: 'admin',
        title: 'Clinic Cleaning Photos Uploaded',
        body: `${branchName} has uploaded cleaning photos.`,
        type: 'clinic_cleaning',
        isRead: false,
        createdAt: serverTimestamp()
      });

      setSuccessMsg('Photos uploaded successfully!');
      setSelectedFiles([]);
      setTodayPhotos(prev => [...prev, ...uploadedUrls]);
      setTimeout(() => setSuccessMsg(''), 4000);

    } catch (err) {
      console.error("Upload error:", err);
      setErrorMsg('Failed to upload photos. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fade-in" style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Camera size={24} color="var(--primary-color)" />
          Clinic Cleaning Photos
        </h1>
      </div>

      <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
        {isThursday ? (
          <div style={{ padding: '16px', background: '#eff6ff', color: '#1d4ed8', borderRadius: '12px', display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '24px', border: '1px solid #bfdbfe' }}>
            <AlertCircle size={20} style={{ marginTop: '2px' }} />
            <div>
              <h3 style={{ margin: '0 0 4px 0', fontSize: '1rem', fontWeight: '700' }}>Mandatory Thursday Cleaning Upload</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.4' }}>
                Today is Thursday. Please ensure the clinic is completely clean and upload clear photos of all areas. These photos will be sent to HR for review.
              </p>
            </div>
          </div>
        ) : (
          <div style={{ padding: '16px', background: '#f8fafc', color: 'var(--text-muted)', borderRadius: '12px', display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '24px', border: '1px solid var(--border-color)' }}>
            <AlertCircle size={20} style={{ marginTop: '2px' }} />
            <div>
              <h3 style={{ margin: '0 0 4px 0', fontSize: '1rem', fontWeight: '700' }}>Clinic Cleaning Upload</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.4' }}>
                You can upload cleaning photos anytime. However, it is strictly mandatory on Thursdays.
              </p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div style={{ padding: '12px', background: '#fee2e2', color: '#b91c1c', borderRadius: '8px', marginBottom: '20px', fontWeight: '600', fontSize: '0.9rem' }}>
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div style={{ padding: '12px', background: '#dcfce7', color: '#15803d', borderRadius: '8px', marginBottom: '20px', fontWeight: '600', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={18} /> {successMsg}
          </div>
        )}

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-main)', marginBottom: '12px' }}>
            Select Photos to Upload
          </label>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
            {selectedFiles.map((file, idx) => (
              <div key={idx} style={{ position: 'relative', width: '120px', height: '120px', borderRadius: '12px', overflow: 'hidden', border: '2px solid var(--border-color)' }}>
                <img src={URL.createObjectURL(file)} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button 
                  onClick={() => removeFile(idx)}
                  style={{ position: 'absolute', top: '4px', right: '4px', background: 'rgba(0,0,0,0.6)', color: '#fff', border: 'none', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
            
            <label style={{ width: '120px', height: '120px', borderRadius: '12px', border: '2px dashed var(--primary-color)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: 'rgba(168, 206, 58, 0.05)', color: 'var(--primary-color)', transition: 'all 0.2s' }}>
              <Upload size={24} style={{ marginBottom: '8px' }} />
              <span style={{ fontSize: '0.8rem', fontWeight: '700' }}>Add Photos</span>
              <input type="file" multiple accept="image/*" onChange={handleFileSelect} style={{ display: 'none' }} />
            </label>
          </div>

          <button 
            onClick={handleUpload} 
            disabled={uploading || selectedFiles.length === 0}
            className="btn-primary" 
            style={{ width: '100%', padding: '14px', fontSize: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', opacity: (uploading || selectedFiles.length === 0) ? 0.6 : 1 }}
          >
            {uploading ? 'Uploading...' : <><Upload size={18} /> Upload {selectedFiles.length} Photos</>}
          </button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: '1.2rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ImageIcon size={20} color="var(--primary-color)" />
          Today's Uploaded Photos
        </h2>

        {loadingToday ? (
          <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>Loading...</div>
        ) : todayPhotos.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.4)', borderRadius: '12px', border: '1px dashed var(--border-color)' }}>
            <ImageIcon size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
            <p style={{ margin: 0 }}>No photos uploaded for today yet.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '16px' }}>
            {todayPhotos.map((url, idx) => (
              <a key={idx} href={url} target="_blank" rel="noreferrer" style={{ display: 'block', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)', aspectRatio: '1/1', background: '#f1f5f9' }}>
                <img src={url} alt={`Upload ${idx+1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClinicCleaningTab;
