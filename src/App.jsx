import React, { useState, useEffect } from 'react';
import { Book, LogOut, Upload, Calendar, CheckCircle, Clock, User, Users } from 'lucide-react';

// Initial data structure
const initialData = {
  users: [
    { id: 'T001', name: 'Dr. Sarah Johnson', email: 'teacher@college.edu', password: 'teacher123', role: 'teacher' },
    { id: 'S001', name: 'John Smith', email: 'john@student.edu', password: 'student123', role: 'student' },
    { id: 'S002', name: 'Emma Davis', email: 'emma@student.edu', password: 'student123', role: 'student' },
    { id: 'S003', name: 'Michael Chen', email: 'michael@student.edu', password: 'student123', role: 'student' }
  ],
  projects: [],
  submissions: []
};

function App() {
  const [data, setData] = useState(() => {
    const saved = localStorage.getItem('projectTrackerData');
    return saved ? JSON.parse(saved) : initialData;
  });
  
  const [currentUser, setCurrentUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [activeView, setActiveView] = useState('projects');
  
  // Project form states
  const [projectForm, setProjectForm] = useState({
    // id is used when editing an existing project
    id: '',
    title: '',
    description: '',
    deadline: '',
    attachmentName: '',
    attachmentData: ''
  });
  
  // Submission form states
  const [submissionForm, setSubmissionForm] = useState({
    projectId: '',
    content: '',
    link: '',
    type: 'text',
    fileName: '',
    fileData: ''
  });

  // helper to read file as data URL
  const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  // Save data to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('projectTrackerData', JSON.stringify(data));
  }, [data]);

  // Login handler
  const handleLogin = (e) => {
    e.preventDefault();
    const user = data.users.find(u => 
      (u.email === loginForm.identifier || u.id === loginForm.identifier) && 
      u.password === loginForm.password
    );
    
    if (user) {
      setCurrentUser(user);
      setLoginForm({ identifier: '', password: '' });
    } else {
      alert('Invalid credentials. Try:\nTeacher: teacher@college.edu / teacher123\nStudent: S001 / student123');
    }
  };

  // Logout handler
  const handleLogout = () => {
    setCurrentUser(null);
    setActiveView('projects');
  };

  // Create project (Teacher only)
  const handleCreateProject = (e) => {
    e.preventDefault();
    // If projectForm.id exists, update existing project
    if (projectForm.id) {
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(p =>
          p.id === projectForm.id
            ? {
                ...p,
                title: projectForm.title,
                description: projectForm.description,
                deadline: projectForm.deadline,
                attachmentName: projectForm.attachmentName || p.attachmentName,
                attachmentData: projectForm.attachmentData || p.attachmentData,
                updatedAt: new Date().toISOString()
              }
            : p
        )
      }));

      // clear form
      setProjectForm({ id: '', title: '', description: '', deadline: '', attachmentName: '', attachmentData: '' });
      setActiveView('projects');
      alert('Project updated successfully!');
      return;
    }

    // Create new project
    const newProject = {
      id: 'P' + (data.projects.length + 1).toString().padStart(3, '0'),
      title: projectForm.title,
      description: projectForm.description,
      deadline: projectForm.deadline,
      attachmentName: projectForm.attachmentName || '',
      attachmentData: projectForm.attachmentData || '',
      createdBy: currentUser.id,
      createdAt: new Date().toISOString(),
      status: 'active'
    };

    setData(prev => ({
      ...prev,
      projects: [...prev.projects, newProject]
    }));

    // reset project form including attachment fields
    setProjectForm({ id: '', title: '', description: '', deadline: '', attachmentName: '', attachmentData: '' });
    setActiveView('projects');
    alert('Project created successfully!');
  };

  // Delete a project (Teacher only)
  const handleDeleteProject = (projectId) => {
    if (!confirm('Delete this project and all its submissions? This cannot be undone.')) return;
    setData(prev => ({
      ...prev,
      projects: prev.projects.filter(p => p.id !== projectId),
      submissions: prev.submissions.filter(s => s.projectId !== projectId)
    }));
    alert('Project deleted.');
  };

  // Edit a project (Teacher only) - populate form and switch to create view
  const handleEditProject = (project) => {
    setProjectForm({
      id: project.id,
      title: project.title || '',
      description: project.description || '',
      deadline: project.deadline || '',
      attachmentName: project.attachmentName || '',
      attachmentData: project.attachmentData || ''
    });
    setActiveView('create');
  };

  // Submit project (Student only)
  const handleSubmitProject = (e) => {
    e.preventDefault();
    
    const existingSubmission = data.submissions.find(
      s => s.projectId === submissionForm.projectId && s.studentId === currentUser.id
    );
    
    if (existingSubmission) {
      // Update existing submission
      setData(prev => ({
        ...prev,
        submissions: prev.submissions.map(s => 
          s.id === existingSubmission.id
                ? {
                ...s,
                content: submissionForm.content,
                link: submissionForm.link,
                type: submissionForm.type,
                // preserve existing file unless student uploaded a new one
                fileName: submissionForm.fileName || s.fileName,
                fileData: submissionForm.fileData || s.fileData,
                submittedAt: new Date().toISOString(),
                status: 'submitted'
              }
            : s
        )
      }));
      alert('Submission updated successfully!');
    } else {
      // Create new submission
      const newSubmission = {
        id: 'SUB' + (data.submissions.length + 1).toString().padStart(3, '0'),
        projectId: submissionForm.projectId,
        studentId: currentUser.id,
        studentName: currentUser.name,
        content: submissionForm.content,
        link: submissionForm.link,
        type: submissionForm.type,
        fileName: submissionForm.fileName || '',
        fileData: submissionForm.fileData || '',
        submittedAt: new Date().toISOString(),
        status: 'submitted',
        teacherComment: '',
        reviewedAt: null
      };
      
      setData(prev => ({
        ...prev,
        submissions: [...prev.submissions, newSubmission]
      }));
      alert('Project submitted successfully!');
    }
    
    setSubmissionForm({ projectId: '', content: '', link: '', type: 'text', fileName: '', fileData: '' });
    setActiveView('projects');
  };

  // Review submission (Teacher only)
  const handleReviewSubmission = (submissionId, comment) => {
    setData(prev => ({
      ...prev,
      submissions: prev.submissions.map(s =>
        s.id === submissionId
          ? {
              ...s,
              status: 'reviewed',
              teacherComment: comment,
              reviewedAt: new Date().toISOString()
            }
          : s
      )
    }));
    alert('Submission reviewed successfully!');
  };

  // Get submission for a project by current student
  const getStudentSubmission = (projectId) => {
    return data.submissions.find(
      s => s.projectId === projectId && s.studentId === currentUser.id
    );
  };

  // Get all submissions for a project (Teacher view)
  const getProjectSubmissions = (projectId) => {
    return data.submissions.filter(s => s.projectId === projectId);
  };

  // Login Screen
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
          <div className="flex items-center justify-center mb-6">
            <Book className="w-12 h-12 text-indigo-600 mr-3" />
            <h1 className="text-3xl font-bold text-gray-800">Project Tracker</h1>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email or Student ID
              </label>
              <input
                type="text"
                value={loginForm.identifier}
                onChange={(e) => setLoginForm({...loginForm, identifier: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="teacher@college.edu or S001"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter password"
                required
              />
            </div>
            
            <button
              type="submit"
              className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition font-medium"
            >
              Login
            </button>
          </form>
          
          <div className="mt-6 p-4 bg-gray-50 rounded-lg text-sm text-gray-600">
            <p className="font-semibold mb-2">Demo Credentials:</p>
            <p><strong>Teacher:</strong> teacher@college.edu / teacher123</p>
            <p><strong>Student:</strong> S001 / student123</p>
          </div>
        </div>
      </div>
    );
  }

  // Main Dashboard
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <Book className="w-8 h-8 text-indigo-600 mr-3" />
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Project Tracker</h1>
              <p className="text-sm text-gray-500">
                {currentUser.role === 'teacher' ? 'Teacher Dashboard' : 'Student Dashboard'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-lg">
              {currentUser.role === 'teacher' ? <Users className="w-5 h-5" /> : <User className="w-5 h-5" />}
              <div>
                <p className="text-sm font-medium">{currentUser.name}</p>
                <p className="text-xs text-gray-500">{currentUser.id}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Navigation Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveView('projects')}
            className={`px-6 py-2 rounded-lg font-medium transition ${
              activeView === 'projects'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            {currentUser.role === 'teacher' ? 'All Projects' : 'My Projects'}
          </button>
          
          {currentUser.role === 'teacher' && (
            <button
              onClick={() => setActiveView('create')}
              className={`px-6 py-2 rounded-lg font-medium transition ${
                activeView === 'create'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              Create Project
            </button>
          )}
          
          {currentUser.role === 'teacher' && (
            <button
              onClick={() => setActiveView('submissions')}
              className={`px-6 py-2 rounded-lg font-medium transition ${
                activeView === 'submissions'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              All Submissions
            </button>
          )}
        </div>

        {/* Projects View */}
        {activeView === 'projects' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              {currentUser.role === 'teacher' ? 'All Projects' : 'Assigned Projects'}
            </h2>
            
            {data.projects.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
                No projects available yet.
              </div>
            ) : (
              data.projects.map(project => {
                const submission = currentUser.role === 'student' ? getStudentSubmission(project.id) : null;
                const allSubmissions = currentUser.role === 'teacher' ? getProjectSubmissions(project.id) : [];
                
                return (
                  <div key={project.id} className="bg-white rounded-lg shadow p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-800">{project.title}</h3>
                        <p className="text-gray-600 mt-2">{project.description}</p>
                      </div>
                      <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm font-medium">
                        {project.id}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>Due: {new Date(project.deadline).toLocaleDateString()}</span>
                      </div>
                      {currentUser.role === 'teacher' && (
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          <span>{allSubmissions.length} submissions</span>
                        </div>
                      )}
                    </div>
                    
                    {currentUser.role === 'student' && (
                      <div className="border-t pt-4">
                        {submission ? (
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {submission.status === 'reviewed' ? (
                                <CheckCircle className="w-5 h-5 text-green-500" />
                              ) : (
                                <Clock className="w-5 h-5 text-yellow-500" />
                              )}
                              <span className="font-medium">
                                Status: {submission.status === 'reviewed' ? 'Reviewed' : 'Submitted'}
                              </span>
                            </div>
                            <button
                              onClick={() => {
                                setSubmissionForm({
                                  projectId: project.id,
                                  content: submission.content,
                                  link: submission.link,
                                  type: submission.type
                                });
                                setActiveView('submit');
                              }}
                              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
                            >
                              View/Edit Submission
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setSubmissionForm({ ...submissionForm, projectId: project.id });
                              setActiveView('submit');
                            }}
                            className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition"
                          >
                            <Upload className="w-4 h-4" />
                            Submit Project
                          </button>
                        )}
                        
                        {submission && submission.teacherComment && (
                          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                            <p className="font-medium text-blue-900 mb-1">Teacher's Feedback:</p>
                            <p className="text-blue-800">{submission.teacherComment}</p>
                          </div>
                        )}
                        {/* show project attachment download if present */}
                        {project.attachmentData && (
                          <div className="mt-4">
                            <a href={project.attachmentData} download={project.attachmentName} className="text-indigo-600 hover:underline">Download Project Attachment ({project.attachmentName})</a>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {currentUser.role === 'teacher' && (
                      <div className="border-t pt-4 flex items-center justify-between">
                        <div>
                          <button
                            onClick={() => setActiveView('submissions')}
                            className="text-indigo-600 hover:text-indigo-700 font-medium mr-4"
                          >
                            View {allSubmissions.length} submission(s) →
                          </button>
                          {project.attachmentData && (
                            <a href={project.attachmentData} download={project.attachmentName} className="text-indigo-600 hover:underline">Download Attachment</a>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditProject(project)}
                            className="px-3 py-1 bg-yellow-400 text-white rounded hover:opacity-90"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteProject(project.id)}
                            className="px-3 py-1 bg-red-500 text-white rounded hover:opacity-90"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Create Project View (Teacher) */}
        {activeView === 'create' && currentUser.role === 'teacher' && (
          <div className="bg-white rounded-lg shadow p-6 max-w-2xl">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Create New Project</h2>
            
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Title *
                </label>
                <input
                  type="text"
                  value={projectForm.title}
                  onChange={(e) => setProjectForm({...projectForm, title: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., Web Development Assignment"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  value={projectForm.description}
                  onChange={(e) => setProjectForm({...projectForm, description: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows="5"
                  placeholder="Describe the project requirements..."
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deadline *
                </label>
                <input
                  type="date"
                  value={projectForm.deadline}
                  onChange={(e) => setProjectForm({...projectForm, deadline: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Attach PDF (optional)</label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const dataUrl = await readFileAsDataUrl(file);
                      setProjectForm(prev => ({ ...prev, attachmentName: file.name, attachmentData: dataUrl }));
                    } else {
                      setProjectForm(prev => ({ ...prev, attachmentName: '', attachmentData: '' }));
                    }
                  }}
                  className="w-full"
                />
                {projectForm.attachmentName && (
                  <p className="text-sm text-gray-600 mt-2">Attached: {projectForm.attachmentName}</p>
                )}
              </div>
              
              <div className="flex gap-4">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition font-medium"
                >
                  Create Project
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('projects')}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Submit Project View (Student) */}
        {activeView === 'submit' && currentUser.role === 'student' && (
          <div className="bg-white rounded-lg shadow p-6 max-w-2xl">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Submit Project</h2>
            
            <form onSubmit={handleSubmitProject} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Submission Type
                </label>
                <select
                  value={submissionForm.type}
                  onChange={(e) => setSubmissionForm({...submissionForm, type: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="text">Text Content</option>
                  <option value="link">Link/URL</option>
                  <option value="file">Upload PDF</option>
                </select>
              </div>
              
              {submissionForm.type === 'text' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Project Content *
                  </label>
                  <textarea
                    value={submissionForm.content}
                    onChange={(e) => setSubmissionForm({...submissionForm, content: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    rows="8"
                    placeholder="Paste your project content here..."
                    required
                  />
                </div>
              )}
              
              {submissionForm.type === 'link' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Project Link *
                  </label>
                  <input
                    type="url"
                    value={submissionForm.link}
                    onChange={(e) => setSubmissionForm({...submissionForm, link: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="https://github.com/yourproject or Google Drive link"
                    required
                  />
                </div>
              )}

              {submissionForm.type === 'file' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Upload PDF *</label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const dataUrl = await readFileAsDataUrl(file);
                        setSubmissionForm(prev => ({ ...prev, fileName: file.name, fileData: dataUrl }));
                      } else {
                        setSubmissionForm(prev => ({ ...prev, fileName: '', fileData: '' }));
                      }
                    }}
                    required
                    className="w-full"
                  />
                  {submissionForm.fileName && (
                    <p className="text-sm text-gray-600 mt-2">Selected: {submissionForm.fileName}</p>
                  )}
                </div>
              )}
              
              <div className="flex gap-4">
                <button
                  type="submit"
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition font-medium"
                >
                  Submit Project
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubmissionForm({ projectId: '', content: '', link: '', type: 'text' });
                    setActiveView('projects');
                  }}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* All Submissions View (Teacher) */}
        {activeView === 'submissions' && currentUser.role === 'teacher' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">All Submissions</h2>
            
            {data.submissions.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
                No submissions yet.
              </div>
            ) : (
              data.submissions.map(submission => {
                const project = data.projects.find(p => p.id === submission.projectId);
                
                return (
                  <div key={submission.id} className="bg-white rounded-lg shadow p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-gray-800">
                          {project?.title || 'Unknown Project'}
                        </h3>
                        <p className="text-gray-600">Submitted by: {submission.studentName}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(submission.submittedAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {submission.status === 'reviewed' ? (
                          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium flex items-center gap-1">
                            <CheckCircle className="w-4 h-4" />
                            Reviewed
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            Pending
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="border-t pt-4 mb-4">
                      {submission.type === 'link' ? (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">Submission Link:</p>
                          <a
                            href={submission.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 hover:underline break-all"
                          >
                            {submission.link}
                          </a>
                        </div>
                      ) : submission.type === 'file' && submission.fileData ? (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">Submission File:</p>
                          <a href={submission.fileData} download={submission.fileName} className="text-indigo-600 hover:underline break-all">{submission.fileName}</a>
                        </div>
                      ) : (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">Submission Content:</p>
                          <p className="text-gray-600 whitespace-pre-wrap bg-gray-50 p-4 rounded">
                            {submission.content}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    {submission.status === 'reviewed' ? (
                      <div className="border-t pt-4">
                        <p className="text-sm font-medium text-gray-700 mb-2">Your Feedback:</p>
                        <p className="text-gray-600 bg-blue-50 p-4 rounded">
                          {submission.teacherComment}
                        </p>
                        <p className="text-xs text-gray-500 mt-2">
                          Reviewed on: {new Date(submission.reviewedAt).toLocaleString()}
                        </p>
                      </div>
                    ) : (
                      <div className="border-t pt-4">
                        <button
                          onClick={() => {
                            const comment = prompt('Enter your feedback for the student:');
                            if (comment) {
                              handleReviewSubmission(submission.id, comment);
                            }
                          }}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                        >
                          Add Feedback & Mark as Reviewed
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
