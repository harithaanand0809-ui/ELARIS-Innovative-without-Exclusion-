import React, { useState, useEffect, useMemo, useRef } from 'react';
import teacherStudyMaterialsService, {
  StudyMaterialItem,
  ClassroomOption,
} from '../../services/teacherStudyMaterialsService';
import { resolveBackendUrl } from '../../services/api';
import styles from './TeacherStudyMaterialsPage.module.css';

const MATERIAL_TYPES = [
  'PDF Notes',
  'Textbooks',
  'Study Guides',
  'Presentations',
  'Question Papers',
  'Reference Materials',
  'Other Learning Resources',
];

const PERMITTED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.jpg', '.jpeg', '.png', '.webp'];

export const TeacherStudyMaterialsPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [classrooms, setClassrooms] = useState<ClassroomOption[]>([]);
  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [search, setSearch] = useState('');
  const [classroomFilter, setClassroomFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Form states
  const [title, setTitle] = useState('');
  const [selectedClassroomId, setSelectedClassroomId] = useState('');
  const [subject, setSubject] = useState('');
  const [materialType, setMaterialType] = useState(MATERIAL_TYPES[0]);
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  // Status message
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await teacherStudyMaterialsService.getMaterials();
      if (res && res.success) {
        const rawClassrooms = res.classrooms || [];
        const normClassrooms = rawClassrooms.map((c: any) => ({
          id: c.classroomId || c.id,
          title: c.classroomName || c.title || 'Classroom',
          subject: c.subject || '',
          type: (c.classroomType || c.type || 'PUBLIC') as 'PUBLIC' | 'PRIVATE',
        }));
        setClassrooms(normClassrooms);
        setMaterials(res.materials || []);
        if (normClassrooms.length > 0 && !selectedClassroomId) {
          setSelectedClassroomId(normClassrooms[0].id);
          setSubject(normClassrooms[0].subject || '');
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load study materials');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // When classroom selection changes, update subject automatically
  const handleClassroomChange = (cid: string) => {
    setSelectedClassroomId(cid);
    const found = classrooms.find((c) => c.id === cid);
    if (found && found.subject) {
      setSubject(found.subject);
    }
  };

  // File selection validation
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: 50MB
    if (file.size > 50 * 1024 * 1024) {
      setErrorMessage('File size exceeds the 50 MB limit. Please select a smaller file.');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Check extension
    const ext = '.' + (file.name.split('.').pop() || '').toLowerCase();
    if (!PERMITTED_EXTENSIONS.includes(ext)) {
      setErrorMessage(
        `Unsupported file type (${ext}). Permitted formats: PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, WEBP.`
      );
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setErrorMessage(null);
    setSelectedFile(file);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Submit Upload Form
  const handleSubmitUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage('Please enter a Material Title.');
      return;
    }
    if (!selectedClassroomId) {
      setErrorMessage('Please select an assigned classroom.');
      return;
    }
    if (!selectedFile) {
      setErrorMessage('Please choose a file to upload.');
      return;
    }

    const selectedCls = classrooms.find((c) => c.id === selectedClassroomId);
    const clsType = selectedCls?.type || 'PUBLIC';

    try {
      setUploading(true);
      setUploadProgress(0);
      setErrorMessage(null);
      setSuccessMessage(null);

      await teacherStudyMaterialsService.uploadMaterial(
        {
          title: title.trim(),
          subject: subject.trim() || selectedCls?.subject || 'General',
          classroomId: selectedClassroomId,
          classroomType: clsType,
          materialType,
          description: description.trim(),
          file: selectedFile,
        },
        (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percent);
          }
        }
      );

      setSuccessMessage(`"${title.trim()}" uploaded successfully for ${selectedCls?.title || 'Classroom'}.`);
      setTitle('');
      setDescription('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadProgress(null);

      // Refresh list
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Error occurred while uploading material.');
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  // Delete Material
  const handleDeleteMaterial = async (item: StudyMaterialItem) => {
    if (!window.confirm(`Are you sure you want to delete "${item.title}"? Students will no longer have access to this resource.`)) {
      return;
    }

    try {
      setErrorMessage(null);
      await teacherStudyMaterialsService.deleteMaterial(item.id);
      setSuccessMessage(`"${item.title}" has been deleted.`);
      setMaterials((prev) => prev.filter((m) => m.id !== item.id));
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to delete material.');
    }
  };

  // Filtered materials
  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      const matchesSearch =
        search === '' ||
        m.title.toLowerCase().includes(search.toLowerCase()) ||
        m.subject.toLowerCase().includes(search.toLowerCase()) ||
        (m.fileName && m.fileName.toLowerCase().includes(search.toLowerCase())) ||
        (m.classroomName && m.classroomName.toLowerCase().includes(search.toLowerCase()));

      const matchesClass = classroomFilter === 'ALL' || m.classroomId === classroomFilter;
      const matchesType = typeFilter === 'ALL' || m.materialType === typeFilter;

      return matchesSearch && matchesClass && matchesType;
    });
  }, [materials, search, classroomFilter, typeFilter]);

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileType?: string) => {
    const t = (fileType || '').toLowerCase();
    if (t.includes('pdf')) return '📕';
    if (t.includes('doc') || t.includes('word')) return '📘';
    if (t.includes('ppt') || t.includes('presentation')) return '📙';
    if (t.includes('image') || t.includes('png') || t.includes('jpg')) return '🖼️';
    return '📄';
  };

  return (
    <div className={styles.pageContainer}>
      {/* 1. HEADER */}
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Upload Study Materials</h1>
        <p className={styles.pageDesc}>
          Upload syllabus notes, reference textbooks, study guides, and assignment question papers for your assigned
          Public and Private Classrooms. Enrolled students can preview and download authorized resources.
        </p>
      </div>

      {/* 2. STATS ROW */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📚</div>
          <div className={styles.statInfo}>
            <div className={styles.statValue}>{materials.length}</div>
            <div className={styles.statLabel}>Uploaded Resources</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>🏛️</div>
          <div className={styles.statInfo}>
            <div className={styles.statValue}>
              {new Set(materials.map((m) => m.classroomId)).size || classrooms.length}
            </div>
            <div className={styles.statLabel}>Active Classrooms</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📥</div>
          <div className={styles.statInfo}>
            <div className={styles.statValue}>
              {materials.reduce((sum, m) => sum + (m.downloadCount || 0), 0)}
            </div>
            <div className={styles.statLabel}>Student Downloads</div>
          </div>
        </div>
      </div>

      {/* ALERTS */}
      {successMessage && (
        <div className={styles.alertSuccess}>
          <span>✓ {successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 800 }}
          >
            ✕
          </button>
        </div>
      )}

      {errorMessage && (
        <div className={styles.alertError}>
          <span>⚠ {errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 800 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. UPLOAD FORM CARD */}
      <div className={styles.uploadCard}>
        <div className={styles.cardHeader}>
          <div className={styles.cardTitleWrap}>
            <span className={styles.cardIcon}>📤</span>
            <div>
              <h2 className={styles.cardTitle}>Add New Learning Resource</h2>
              <p className={styles.cardSubtitle}>
                Select target classroom and upload lecture materials up to 50 MB
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmitUpload}>
          <div className={styles.formGrid}>
            {/* Title */}
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>
                Material Title <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="text"
                className={styles.formInput}
                placeholder="e.g. Unit 3: Graph Traversal & Dijkstra's Algorithm Notes"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            {/* Target Classroom */}
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>
                Classroom <span className={styles.requiredStar}>*</span>
              </label>
              <select
                className={styles.formSelect}
                value={selectedClassroomId}
                onChange={(e) => handleClassroomChange(e.target.value)}
                required
              >
                {classrooms.map((cls, idx) => (
                  <option key={`${cls.id || (cls as { _id?: string })._id || cls.title}-${idx}`} value={cls.id}>
                    [{cls.type}] {cls.title} ({cls.subject})
                  </option>
                ))}
              </select>
            </div>

            {/* Subject */}
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>
                Subject <span className={styles.requiredStar}>*</span>
              </label>
              <input
                type="text"
                className={styles.formInput}
                placeholder="e.g. Data Structures & Algorithms"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>

            {/* Material Type */}
            <div className={styles.formGroup}>
              <label className={styles.formLabel}>
                Material Type <span className={styles.requiredStar}>*</span>
              </label>
              <select
                className={styles.formSelect}
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value)}
                required
              >
                {MATERIAL_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            {/* Description (Optional) */}
            <div className={styles.formGroupFull}>
              <label className={styles.formLabel}>Description (Optional)</label>
              <textarea
                className={styles.formTextarea}
                placeholder="Brief summary of topics covered, recommended readings, or instructions for students..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
              />
            </div>

            {/* Upload File Zone */}
            <div className={styles.formGroupFull}>
              <label className={styles.formLabel}>
                Upload File <span className={styles.requiredStar}>*</span>
              </label>

              {!selectedFile ? (
                <div
                  className={styles.fileDropZone}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className={styles.dropZoneIcon}>📁</div>
                  <div className={styles.dropZoneText}>Click or drag file here to upload</div>
                  <div className={styles.dropZoneSubtext}>
                    Supported formats: PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, WEBP (Max: 50 MB)
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className={styles.hiddenFileInput}
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                    onChange={handleFileChange}
                  />
                </div>
              ) : (
                <div className={styles.selectedFileInfo}>
                  <div className={styles.selectedFileName}>
                    <span>{getFileIcon(selectedFile.type)}</span>
                    <span>{selectedFile.name}</span>
                    <span className={styles.selectedFileSize}>
                      ({formatFileSize(selectedFile.size)})
                    </span>
                  </div>
                  <button
                    type="button"
                    className={styles.removeFileBtn}
                    onClick={handleRemoveFile}
                    title="Remove selected file"
                  >
                    ✕ Remove
                  </button>
                </div>
              )}

              {/* Progress bar */}
              {uploadProgress !== null && (
                <div className={styles.progressContainer}>
                  <div className={styles.progressBarTrack}>
                    <div
                      className={styles.progressBarFill}
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <div className={styles.progressLabel}>
                    <span>Uploading file to secure repository...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className={styles.formActions}>
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={uploading || !selectedFile || !title.trim()}
            >
              <span>{uploading ? 'Uploading...' : 'Upload Learning Material'}</span>
              <span>&rarr;</span>
            </button>
          </div>
        </form>
      </div>

      {/* 4. UPLOADED MATERIALS TABLE CARD */}
      <div className={styles.tableCard}>
        <div className={styles.tableToolbar}>
          <h2 className={styles.toolbarTitle}>
            <span>📑</span>
            <span>Uploaded Learning Resources ({filteredMaterials.length})</span>
          </h2>

          <div className={styles.toolbarFilters}>
            {/* Search */}
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search title, subject, file..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {/* Classroom Filter */}
            <select
              className={styles.filterSelect}
              value={classroomFilter}
              onChange={(e) => setClassroomFilter(e.target.value)}
            >
              <option value="ALL">All Classrooms</option>
              {classrooms.map((c, idx) => (
                <option key={`${c.id || (c as { _id?: string })._id || c.title}-${idx}`} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            {/* Material Type Filter */}
            <select
              className={styles.filterSelect}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">All Material Types</option>
              {MATERIAL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Materials Table */}
        {filteredMaterials.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📂</div>
            <h3 className={styles.emptyTitle}>No Study Materials Uploaded Yet</h3>
            <p className={styles.emptyDesc}>
              {materials.length === 0
                ? 'Use the upload form above to share lecture notes, guides, and assignments with your students.'
                : 'No materials match your current search and filter criteria.'}
            </p>
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.materialsTable}>
              <thead>
                <tr>
                  <th>Material Title</th>
                  <th>Classroom</th>
                  <th>Subject</th>
                  <th>Type</th>
                  <th>File Details</th>
                  <th>Uploaded Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMaterials.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className={styles.materialTitleCell}>
                        <span className={styles.materialTitle}>{item.title}</span>
                        {item.description && (
                          <span className={styles.materialDesc} title={item.description}>
                            {item.description}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div>
                        <strong>{item.classroomName || 'Classroom'}</strong>
                        <div>
                          <span
                            className={`${styles.classroomBadge} ${
                              item.classroomType === 'PRIVATE' ? styles.badgePrivate : styles.badgePublic
                            }`}
                          >
                            {item.classroomType === 'PRIVATE' ? '🔒 Private' : '🏛️ Public'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>{item.subject}</td>
                    <td>
                      <span className={styles.typeBadge}>{item.materialType}</span>
                    </td>
                    <td>
                      <div className={styles.fileInfoWrap}>
                        <span className={styles.fileIcon}>{getFileIcon(item.fileType)}</span>
                        <div className={styles.fileMeta}>
                          <span className={styles.fileName} title={item.fileName}>
                            {item.fileName}
                          </span>
                          <span className={styles.fileSize}>{formatFileSize(item.fileSize)}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      {item.uploadedAt ? new Date(item.uploadedAt).toLocaleDateString() : 'Recent'}
                    </td>
                    <td>
                      <div className={styles.actionBtnsWrap}>
                        <a
                          href={resolveBackendUrl(item.fileUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${styles.btnAction} ${styles.btnDownload}`}
                          title="Open or Preview File"
                        >
                          <span>Preview / Open</span>
                        </a>
                        <button
                          type="button"
                          className={`${styles.btnAction} ${styles.btnDelete}`}
                          onClick={() => handleDeleteMaterial(item)}
                          title="Delete Material"
                        >
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherStudyMaterialsPage;
