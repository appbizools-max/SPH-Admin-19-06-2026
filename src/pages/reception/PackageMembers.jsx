import { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { collection, query, getDocs, addDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { Package, User, Phone, Search, Plus, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const PackageMembers = () => {
  const { userData } = useAuth();
  
  const normalizeBranch = (branch) => {
    if (!branch) return '';
    const str = branch.toLowerCase().trim();
    if (str.includes('kphb')) return 'kphb';
    if (str.includes('chnr') || str.includes('chandanagar') || str.includes('chandnagar')) return 'chandnagar';
    if (str.includes('dsnr') || str.includes('dilsukhnagar') || str.includes('dilshuknagar')) return 'dilshuknagar';
    if (str.includes('nallagandla')) return 'nallagandla';
    return str.replace(/\s*branch\s*/i, '').trim();
  };

  const matchBranch = (item) => {
    if (!userData?.branchId) return true;
    if (!item) return false;
    const normVal = normalizeBranch(item.branchId);
    const normName = normalizeBranch(item.branchName);
    const normUserId = normalizeBranch(userData.branchId);
    const normUserName = normalizeBranch(userData.branchName);
    return normVal === normUserId || normVal === normUserName || 
           normName === normUserId || normName === normUserName ||
           item.branchId === userData.branchId || item.branchId === userData.branchName ||
           item.branchName === userData.branchName || item.branchName === userData.branchId;
  };

  const [loading, setLoading] = useState(true);
  const [packageMembers, setPackageMembers] = useState([]);
  const [filteredMembers, setFilteredMembers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Add Member Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [patientMobile, setPatientMobile] = useState('');
  const [packageName, setPackageName] = useState('Standard Homeopathy Package');
  const [totalAmount, setTotalAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('0');

  // Date States
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(new Date().setMonth(new Date().getMonth() + 3)).toISOString().split('T')[0]
  );

  // Patient autocomplete states
  const [patientSearch, setPatientSearch] = useState('');
  const [patientSearchResults, setPatientSearchResults] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(null);

  // Stats
  const [stats, setStats] = useState({
    totalMembers: 0,
    totalPaid: 0,
    totalPending: 0
  });

  useEffect(() => {
    // Realtime listener for package members
    const q = query(collection(db, 'package_members'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = [];
      let paidSum = 0;
      let pendingSum = 0;

      snapshot.forEach((doc) => {
        const data = doc.data();
        if (!matchBranch(data)) return;

        const total = parseFloat(data.totalAmount) || 0;
        const paid = parseFloat(data.paidAmount) || 0;
        const balance = total - paid;

        paidSum += paid;
        pendingSum += balance;

        list.push({
          id: doc.id,
          ...data,
          balanceAmount: balance
        });
      });

      // Sort list by creation date descending
      list.sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
        return timeB - timeA;
      });

      setPackageMembers(list);
      setFilteredMembers(list);
      setStats({
        totalMembers: list.length,
        totalPaid: paidSum,
        totalPending: pendingSum
      });
      setLoading(false);
    }, (error) => {
      console.error("Error reading package members: ", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userData]);

  const handleLiveSearch = (text) => {
    setSearchQuery(text);
    if (!text.trim()) {
      setFilteredMembers(packageMembers);
      return;
    }
    const queryLower = text.toLowerCase();
    const filtered = packageMembers.filter(member =>
      member.patientName?.toLowerCase().includes(queryLower) ||
      member.patientMobile?.includes(queryLower) ||
      member.packageName?.toLowerCase().includes(queryLower)
    );
    setFilteredMembers(filtered);
  };

  const searchPatients = async (text) => {
    setPatientSearch(text);
    if (text.length < 3) {
      setPatientSearchResults([]);
      return;
    }

    try {
      const q = query(collection(db, 'patients'));
      const snapshot = await getDocs(q);
      const list = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        if (d.fullName?.toLowerCase().includes(text.toLowerCase()) || d.phone?.includes(text)) {
          list.push({ id: doc.id, ...d });
        }
      });
      setPatientSearchResults(list.slice(0, 5));
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectPatient = (p) => {
    setSelectedPatientId(p.id);
    setPatientName(p.fullName);
    setPatientMobile(p.phone);
    setPatientSearch('');
    setPatientSearchResults([]);
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    if (!patientName.trim() || !patientMobile.trim() || !totalAmount.trim()) {
      alert('Please fill in patient name, phone, and total amount.');
      return;
    }

    const total = parseFloat(totalAmount) || 0;
    const paid = parseFloat(paidAmount) || 0;
    const balance = total - paid;

    if (paid > total) {
      alert('Paid amount cannot exceed total package amount.');
      return;
    }

    try {
      await addDoc(collection(db, 'package_members'), {
        patientId: selectedPatientId || '',
        patientName: patientName.trim(),
        patientMobile: patientMobile.trim(),
        packageName: packageName.trim(),
        totalAmount: total,
        paidAmount: paid,
        balanceAmount: balance,
        startDate: startDate,
        endDate: endDate,
        status: 'active',
        branchId: userData?.branchId || 'KPHB',
        branchName: userData?.branchName || 'KPHB Branch',
        createdAt: serverTimestamp(),
        createdBy: userData?.uid || 'doctor',
        createdByName: userData?.name || 'Doctor'
      });

      // Clear states
      setPatientName('');
      setPatientMobile('');
      setPackageName('Standard Homeopathy Package');
      setTotalAmount('');
      setPaidAmount('0');
      setSelectedPatientId(null);
      setStartDate(new Date().toISOString().split('T')[0]);
      setEndDate(new Date(new Date().setMonth(new Date().getMonth() + 3)).toISOString().split('T')[0]);
      setModalVisible(false);

      alert('Package member added successfully!');
    } catch (e) {
      console.error(e);
      alert('Failed to save package membership.');
    }
  };

  const isPackageActive = (startDateStr, endDateStr) => {
    if (!startDateStr || !endDateStr) return false;
    const today = new Date().toISOString().split('T')[0];
    return today >= startDateStr && today <= endDateStr;
  };

  return (
    <div className="fade-in">
      <div className="flex-between" style={{ marginBottom: '32px' }}>
        <div>
          <h2>Package Members</h2>
          <p style={{ color: 'var(--text-muted)' }}>Homeopathy Subscriptions & Installments</p>
        </div>
        <button className="btn-primary" onClick={() => setModalVisible(true)}>
          <Plus size={16} /> Add Member
        </button>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '24px' }}>
        <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
          <h3>{stats.totalMembers}</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Total Members</p>
        </div>
        <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
          <h3 style={{ color: 'var(--primary-color)' }}>₹{stats.totalPaid}</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Total Paid</p>
        </div>
        <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
          <h3 style={{ color: '#ef4444' }}>₹{stats.totalPending}</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Total Pending</p>
        </div>
      </div>

      {/* Searchbar */}
      <div style={{ position: 'relative', marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Search member name, phone or package..."
          className="glass-input"
          value={searchQuery}
          onChange={(e) => handleLiveSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="table-container glass-panel">
        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Contact</th>
              <th>Package</th>
              <th>Duration</th>
              <th>Total</th>
              <th>Paid</th>
              <th>Balance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredMembers.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
                  No members found.
                </td>
              </tr>
            ) : (
              filteredMembers.map((member) => {
                const active = isPackageActive(member.startDate, member.endDate);
                return (
                  <tr key={member.id}>
                    <td style={{ fontWeight: 600 }}>{member.patientName}</td>
                    <td>{member.patientMobile}</td>
                    <td>{member.packageName}</td>
                    <td>{member.startDate} to {member.endDate}</td>
                    <td>₹{member.totalAmount}</td>
                    <td style={{ color: 'var(--primary-color)', fontWeight: 600 }}>₹{member.paidAmount}</td>
                    <td style={{ color: member.balanceAmount > 0 ? '#ef4444' : 'var(--primary-color)', fontWeight: 600 }}>
                      ₹{member.balanceAmount}
                    </td>
                    <td>
                      <span className={`badge ${active ? 'badge-primary' : 'badge-secondary'}`}>
                        {active ? 'ACTIVE' : 'EXPIRED'}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modalVisible && (
        <div className="modal-backdrop" style={{ display: 'flex', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, justifyContent: 'center', alignItems: 'center' }}>
          <div className="glass-panel" style={{ width: '500px', padding: '32px', position: 'relative', background: 'var(--bg-panel)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="flex-between" style={{ marginBottom: '20px' }}>
              <h3>Add Package Member</h3>
              <button onClick={() => setModalVisible(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveMember}>
              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Search Patient (Min 3 chars)</label>
                <input
                  type="text"
                  className="glass-input"
                  placeholder="Type patient name or phone..."
                  value={patientSearch}
                  onChange={(e) => searchPatients(e.target.value)}
                />
                {patientSearchResults.length > 0 && (
                  <div style={{ background: '#2d3748', border: '1px solid #4a5568', borderRadius: '8px', marginTop: '4px', overflow: 'hidden' }}>
                    {patientSearchResults.map((p) => (
                      <div
                        key={p.id}
                        style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #4a5568' }}
                        onClick={() => handleSelectPatient(p)}
                      >
                        <div style={{ fontWeight: 600, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px', color: '#ffffff' }}>
                          <span>{p.fullName}</span>
                          {(p.source === 'appointments' || p._type === 'online' || p.source === 'UserApp') && (
                            <span style={{ fontSize: '8px', background: '#f5f3ff', color: '#7c3aed', border: '1px solid #ddd6fe', padding: '1px 4px', borderRadius: '4px', fontWeight: '800' }}>APP</span>
                          )}
                          {p.packageId && (
                            <span style={{ fontSize: '8px', background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', padding: '1px 4px', borderRadius: '4px', fontWeight: '800' }}>PKG</span>
                          )}
                        </div>
                        <div style={{ fontSize: '11px', color: '#a0aec0', marginTop: '2px' }}>{p.phone}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Patient Name *</label>
                <input
                  type="text"
                  className="glass-input"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Patient Mobile *</label>
                <input
                  type="text"
                  className="glass-input"
                  required
                  value={patientMobile}
                  onChange={(e) => setPatientMobile(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Package Name</label>
                <input
                  type="text"
                  className="glass-input"
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Total Amount (₹) *</label>
                  <input
                    type="number"
                    className="glass-input"
                    required
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Advance Paid (₹)</label>
                  <input
                    type="number"
                    className="glass-input"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '24px' }}>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="glass-input"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="glass-input"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                Register Package Membership
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PackageMembers;
