import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';
import { useReactToPrint } from 'react-to-print';
import { getProfiles } from '../components/Settings';
import { BloomLevels } from './Home';
import logo from '../assets/images/logo.PNG';

const COLORS = [
  '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#EC4899',
  '#8B5A2B', '#6B7280', '#84CC16', '#F97316'
];

export function Analytics() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [mostRecentSession, setMostRecentSession] = useState(null);
    const [pieData, setPieData] = useState(null);
    const [statistics, setStatistics] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [profiles, setProfiles] = useState([]);
    const [selectedProfile, setSelectedProfile] = useState('1st year');
    const [selectedQuestion, setSelectedQuestion] = useState(null);
    const [questionPercentages, setQuestionPercentages] = useState({});


    const printRef = useRef();

    useEffect(() => {
        // Load profiles from Settings
        const savedProfiles = getProfiles();  // TO-DO :change from local storage
        console.log('📁 Loaded profiles:', savedProfiles);
        setProfiles(savedProfiles);

        const documentIdFromUrl = searchParams.get('document');
        if (documentIdFromUrl) {
            // Load the specific document from URL parameter
            // Set the document info first
            setMostRecentSession({
                document_id: documentIdFromUrl,
                documentName: `Document ${documentIdFromUrl.slice(0, 8)}...`,
                created_at: new Date().toISOString(),
                numQuestions: 0
            });
            fetchAnalyticsData(documentIdFromUrl);
        } else {
            // Load the most recent document if no specific document is specified
            fetchMostRecentSession();
        }
    }, [searchParams]);


    const bringBackSummaryRef = useRef(null);

    useEffect(() => {

      const handleClickOutside = (event) => {
        
        if (bringBackSummaryRef.current && !bringBackSummaryRef.current.contains(event.target)) {

          setSelectedQuestion(null);

        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [selectedQuestion]);


    const fetchMostRecentSession = async () => {
        setLoading(true);
        setError('');
        
        try {
            const response = await fetch('http://localhost:5001/session_previews');
            const data = await response.json();
            
            if (data && Array.isArray(data) && data.length > 0) {
                const recentDocument = {
                    document_id: data[0].document_id || data[0]._id,
                    documentName: data[0].documentName,
                    created_at: data[0].created_at,
                    numQuestions: data[0].numQuestions
                };
                setMostRecentSession(recentDocument);
                await fetchAnalyticsData(recentDocument.document_id);
            } else {
                setError('No sessions found');
                setLoading(false);
            }
        } catch (err) {
            setError('Failed to fetch recent session');
            console.error('Error fetching recent session:', err);
            setLoading(false);
        }
    };

    const fetchAnalyticsData = async (documentId) => {
        try {
            console.log('Fetching analytics data for document ID:', documentId);

            // Clear only session-based changes when loading new data
            // (Backend-persisted flags will still show via result.flag === 1)
            setManuallyChangedQuestions(new Set());

            // First, get the document questions
            console.log('📋 Fetching questions for document:', documentId);
            const questionsResponse = await fetch(`http://localhost:5001/get_questions_from_document?document_id=${documentId}`);
            if (questionsResponse.ok) {
                const questionsData = await questionsResponse.json();
                console.log('📋 Questions fetched:', questionsData);
                setQuestions(questionsData || []);
            } else {
                console.error('📋 Failed to fetch questions:', questionsResponse.status);
                setQuestions([]);
            }

            const [pieResponse, statsResponse] = await Promise.all([
                fetch('http://localhost:5001/get_pie_chart', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ document_id: documentId })
                }),
                fetch('http://localhost:5001/get_statistics', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ document_id: documentId })
                })
            ]);

            if (!pieResponse.ok || !statsResponse.ok) {
                const errors = [];
                if (!pieResponse.ok) errors.push(`pie-chart status ${pieResponse.status}`);
                if (!statsResponse.ok) errors.push(`statistics status ${statsResponse.status}`);
                throw new Error('Failed to fetch analytics data: ' + errors.join(', '));
            }

            const pie = await pieResponse.json();
            const stats = await statsResponse.json();

            // Transform pie data to match expected format
            const transformedPieData = {
                pie_chart_data: pie.pie_data || [],
                total_marks: pie.total_marks || 0,
                categories_count: pie.categories_count || 0
            };

            setPieData(transformedPieData);
            setStatistics(stats);
        } catch (err) {
            setError('Failed to fetch analytics data');
            console.error('Error fetching analytics:', err);
        } finally {
            setLoading(false);
        }
    };


    // Use the fetched questions
    const sessionResults = questions || [];

    console.log('📊 Analytics Debug:', {
        questionsCount: questions.length,
        mostRecentSession: mostRecentSession?.document_id,
        firstQuestion: questions[0]
    });
    

    // Get target percentages from selected profile using original Bloom taxonomy
    const getTargetPercentages = () => {
        const profile = profiles.find(p => p.label === selectedProfile);
        if (profile) {
            // Handle both old and new category naming for backward compatibility
            return {
                'Knowledge': profile.targets.Knowledge || profile.targets.Remember || 0,
                'Comprehension': profile.targets.Comprehension || profile.targets.Understand || 0,
                'Application': profile.targets.Application || profile.targets.Apply || 0,
                'Analysis': profile.targets.Analysis || profile.targets.Analyse || 0,
                'Evaluation': profile.targets.Evaluation || profile.targets.Evaluate || 0,
                'Synthesis': profile.targets.Synthesis || profile.targets.Create || 0
            };
        }
        // Default fallback using original taxonomy
        return {
            'Knowledge': 15,
            'Comprehension': 20,
            'Application': 25,
            'Analysis': 20,
            'Evaluation': 10,
            'Synthesis': 10
        };
    };

    // Sensitivity threshold state
    const [sensitivity, setSensitivity] = useState(85);
    
    // State to track which questions are being updated
    const [updatingQuestions, setUpdatingQuestions] = useState(new Set());
    const [manuallyChangedQuestions, setManuallyChangedQuestions] = useState(new Set());
    
    // Calculate summary statistics
    const calculateSummaryStats = () => {
        if (!sessionResults.length) return null;

        const totalQuestions = sessionResults.length;
        const totalMarks = sessionResults.reduce((sum, result) => sum + (result.mark || 0), 0);
        const averageMark = totalMarks / totalQuestions;

        // Calculate confidence statistics
        const confidenceScores = sessionResults
            .map(result => result?.classifications?.[0]?.score)
            .filter(score => score !== undefined);

        const averageConfidence = confidenceScores.length > 0
            ? confidenceScores.reduce((sum, score) => sum + score, 0) / confidenceScores.length
            : 0;

        // Get unique categories from label field
        const categories = new Set();
        sessionResults.forEach(result => {
            const category = result?.label;
            if (category) categories.add(category);
        });

        // Calculate mark distribution
        const markRanges = {
            '1': 0,
            '2': 0,
            '3': 0,
            '4+': 0
        };

        sessionResults.forEach(result => {
            const mark = result.mark || 0;
            if (mark == 1) markRanges['1']++;
            else if (mark == 2) markRanges['2']++;
            else if (mark == 3) markRanges['3']++;
            else if (mark >= 4) markRanges['4+']++;
        });

        return {
            totalQuestions,
            totalMarks,
            averageMark,
            averageConfidence: averageConfidence * 100,
            uniqueCategories: categories.size,
            markRanges,
            sessionDate: mostRecentSession?.created_at
        };
    };

    const summaryStats = calculateSummaryStats();

    // Calculate radar chart data using original Bloom taxonomy
    const calculateRadarData = () => {
        if (!pieData?.pie_chart_data) return [];

        const targetPercentages = getTargetPercentages();

        // Group actual data by original category names (no normalization)
        const actualData = {};
        pieData.pie_chart_data.forEach(item => {
            const categoryName = item.category;
            if (actualData[categoryName]) {
                actualData[categoryName] += item.percentage;
            } else {
                actualData[categoryName] = item.percentage;
            }
        });

        // Use the original Bloom taxonomy categories
        const originalCategories = Object.keys(targetPercentages);

        return originalCategories.map(category => {
            return {
                category,
                actual: actualData[category] || 0,
                target: targetPercentages[category] || 0
            };
        });
    };

    const radarData = calculateRadarData();

    // Debug radar data
    console.log(' Radar Data:', radarData);
    console.log(' Selected Profile:', selectedProfile);
    console.log(' Target Percentages:', getTargetPercentages());
    console.log(' Pie Data:', pieData?.pie_chart_data);

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: 'Session Analytics Summary',
        removeAfterPrint: true,
        pageStyle: `
            @page {
                size: A4;
                margin: 15mm;
                @top-left { content: ""; }
                @top-center { content: ""; }
                @top-right { content: ""; }
                @bottom-left { content: ""; }
                @bottom-center { content: ""; }
                @bottom-right { content: ""; }
            }
            @media print {
                body {
                    -webkit-print-color-adjust: exact !important;
                    color-adjust: exact !important;
                    margin: 0 !important;
                    padding: 0 !important;
                }
                * {
                    visibility: hidden;
                }
                .print-report, .print-report * {
                    visibility: visible;
                }
                .print-report {
                    position: absolute;
                    left: 0;
                    top: 0;
                    width: 100%;
                }
                html, body {
                    background: white !important;
                    font-size: 12pt !important;
                }
                @page :first {
                    margin-top: 15mm;
                }
                @page :left {
                    margin: 15mm;
                }
                @page :right {
                    margin: 15mm;
                }
            }
        `
    });

    // Handle category change for a specific question
    const handleCategoryChange = async (questionId, newCategory) => {
        // Try to get document ID from URL parameter first, then from state
        const documentIdFromUrl = searchParams.get('document');
        const documentId = documentIdFromUrl || mostRecentSession?.document_id;

        console.log('🔄 Updating category:', {
            questionId,
            newCategory,
            documentId,
            fromUrl: documentIdFromUrl,
            fromState: mostRecentSession?.document_id
        });

        if (!documentId) {
            console.error('🔄 No document ID available');
            setError('No document ID found. Please reload the page or select a document.');
            return;
        }

        // Add this question to the updating set
        setUpdatingQuestions(prev => new Set(prev).add(questionId));

        try {
            const requestBody = {
                document_id: documentId,
                question_id: questionId,
                new_label: newCategory
            };
            console.log('🔄 Request body:', requestBody);

            const response = await fetch(
                'http://localhost:5001/update_single_question',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(requestBody)
                }
            );

            console.log('🔄 Update response status:', response.status);

            if (response.ok) {
                const responseData = await response.json();
                console.log('🔄 Update successful:', responseData);

                // Mark this question as manually changed
                setManuallyChangedQuestions(prev => new Set(prev).add(questionId));

                // Refresh all the analytics data to reflect the change
                await fetchAnalyticsData(documentId);

                // Clear any existing errors
                setError('');
            } else {
                const errorText = await response.text();
                console.error('🔄 Failed to update category:', response.status, errorText);
                setError(`Failed to update category: ${response.status} ${errorText}`);
            }
        } catch (err) {
            console.error('🔄 Error updating category:', err);
            setError(`Failed to update category: ${err.message}`);
        } finally {
            // Remove this question from the updating set
            setUpdatingQuestions(prev => {
                const newSet = new Set(prev);
                newSet.delete(questionId);
                return newSet;
            });
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8 relative">
            {/* Logo - clickable to return home */}
            <img
                className='absolute top-4 left-4 cursor-pointer hover:opacity-80 transition-opacity'
                src={logo}
                width="150px"
                alt="BloomIQ Logo"
                onClick={() => navigate('/')}
            />

            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold ml-22 text-gray-900 mb-10 mt-5">Analytics Dashboard</h1>
                    <button
                        onClick={handlePrint}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                        </svg>
                        <span>Print/Export Report</span>
                    </button>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                        {error}
                    </div>
                )}

                {loading && (
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                        <p className="mt-4 text-gray-600">Loading analytics...</p>
                    </div>
                )}

                {statistics && !loading && (
                    <>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                            {pieData && pieData.pie_chart_data && pieData.pie_chart_data.length > 0 && (
                                <div className="bg-white rounded-lg shadow p-6">
                                    <h3 className="text-xl font-semibold text-gray-900 mb-6">Marks Distribution by Category</h3>
                                    <ResponsiveContainer width="100%" height={300}>
                                        <PieChart>
                                            <Pie
                                                data={pieData.pie_chart_data}
                                                cx="50%"
                                                cy="50%"
                                                labelLine={false}
                                                label={({ percentage }) => `${percentage}%`}
                                                outerRadius={80}
                                                fill="#8884d8"
                                                dataKey="marks"
                                            >
                                                {pieData.pie_chart_data.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Legend 
                                                formatter={(value, entry) => entry.payload?.category ?? value}
                                                wrapperStyle={{ paddingTop: '20px' }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <p className="text-sm text-gray-600 text-center mt-4">
                                        Total: {pieData.total_marks ?? 0} marks across {pieData.categories_count ?? 0} categories
                                    </p>
                                </div>
                            )}
                            {/* Radar Chart - Actual vs Target */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-xl font-semibold text-gray-900 mb-6">Actual vs Target Distribution</h3>
                                
                                {radarData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={300}>
                                        <RadarChart cx="50%" cy="40%" outerRadius="70%" data={radarData}>
                                            <PolarGrid />
                                            <PolarAngleAxis dataKey="category" tickFormatter={(category) => {
                                              const item = radarData.find(d => d.category === category);
                                              return `${category} (${item?.actual ?? 0}%)`;
                                            }} />
                                            <Radar
                                                name="Actual"
                                                dataKey="actual"
                                                stroke="#10B981"
                                                fill="#10B981"
                                                fillOpacity={0.3}
                                                strokeWidth={2}
                                            />
                                            <Radar
                                                name={`Target (${selectedProfile})`}
                                                dataKey="target"
                                                stroke="#3B82F6"
                                                fill="#3B82F6"
                                                fillOpacity={0.1}
                                                strokeWidth={2}
                                                strokeDasharray="5 5"
                                            />
                                            <Legend />
                                        </RadarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-300 flex items-center justify-center text-gray-500">
                                        <p>No data available for radar chart</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Sensitivity Slider and Profile Selection */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                            {/* Sensitivity Slider */}
                            <div className="bg-white rounded-lg shadow p-6 lg:col-span-2">
                                <div className="flex items-center justify-between ">
                                    <h3 className="text-xl font-semibold text-gray-900">Confidence Sensitivity</h3>
                                    <div className="flex items-center space-x-2">
                                        <span className="text-sm text-gray-600">Threshold:</span>
                                        <span className="text-lg font-semibold text-blue-600">{sensitivity}%</span>
                                    </div>
                                </div>
                                
                                <div className="flex items-center space-x-4">
                                    <span className="text-sm text-gray-500 w-8">0%</span>
                                    <div className="flex-1 relative">
                                        <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            value={sensitivity}
                                            onChange={(e) => setSensitivity(parseInt(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none slider"
                                        />
                                    </div>
                                    <span className="text-sm text-gray-500 w-12">100%</span>
                                </div>
                            </div>

                            {/* Profile Selection */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-xl font-semibold text-gray-900">Analysis Profile</h3>
                                </div>

                                <select
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    value={selectedProfile}
                                    onChange={(e) => setSelectedProfile(e.target.value)}
                                >
                                    {profiles.map(profile => (
                                        <option key={profile.label} value={profile.label}>
                                            {profile.label}
                                        </option>
                                    ))}
                                </select>

                                {/* Show current profile targets */}
                                {/* <div className="mt-3 text-sm text-gray-600">
                                    <p className="font-medium mb-1">Target Distribution:</p>
                                    {Object.entries(getTargetPercentages()).map(([category, percentage]) => (
                                        <span key={category} className="inline-block mr-3 mb-1">
                                            {category}: {percentage}%
                                        </span>
                                    ))}
                                </div> */}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                            {/* Question Breakdown */}
                            <div className="max-h h-[calc(100vh-120px)] overflow-y-auto bg-white rounded-lg shadow p-6 lg:col-span-2">
                                <h3 className="text-xl font-semibold text-gray-900 mb-6">Question Breakdown</h3>

                                {sessionResults.length === 0 ? (
                                    <p className="text-gray-600">No questions available for this session.</p>
                                ) : (
                                    <div className="overflow-x-auto" ref={bringBackSummaryRef}>
                                        <table className="min-w-full divide-y divide-gray-200">
                                            <thead className="bg-gray-50">
                                                <tr>
                                                    <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">#</th>
                                                    <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Question</th>
                                                    <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Mark</th>
                                                    <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Category</th>
                                                    <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Confidence</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200">
                                                {sessionResults.map((result, idx) => {
                                                    // Debug log to see the result structure
                                                    if (idx === 0) {
                                                        console.log('🔍 First question structure:', result);
                                                        console.log('🔍 Flag value:', result.flag, 'Type:', typeof result.flag);
                                                    }

                                                    const topClassification = result?.classifications && result.classifications[0];
                                                    const confidence = topClassification ? topClassification.score * 100 : 0;
                                                    const needsFlag = confidence < sensitivity;
                                                    const questionId = result?._id || idx;
                                                    const defaultPercent = topClassification ? (topClassification.score * 100).toFixed(1) : '0.0';
                                                    const currentPercent = questionPercentages[questionId] ?? defaultPercent;

                                                    // Mark as manually changed if:
                                                    // 1. We've tracked it as changed in this session, OR
                                                    // 2. The backend flag indicates it was manually changed (flag === 1)
                                                    const sessionChanged = manuallyChangedQuestions.has(questionId);
                                                    const backendChanged = result.flag === 1;
                                                    const isManuallyChanged = sessionChanged || backendChanged;

                                                    return (
                                                            <tr key={questionId} className={needsFlag ? 'bg-red-50' : '' + selectedQuestion == questionId ? 'bg-blue-50' : ''} onClick={
                                                                (e) => {
                                                                  setSelectedQuestion(selectedQuestion == questionId ? null : questionId)
                                                                }
                                                            }>
                                                            <td className="px-4 py-2 text-sm text-gray-500">{idx + 1}</td>
                                                            <td className="px-4 py-2 text-sm text-gray-900 break-words max-w-[60ch]">
                                                                <div className="flex items-center space-x-2">
                                                                    <span>{result.clean_text || result.text || '-'}</span>
                                                                    {needsFlag && (
                                                                      <span className="text-red-500 text-xs">🚩</span> 
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-2 text-sm text-gray-600">{result.mark ?? '-'}</td>
                                                            <td className="px-4 py-2 text-sm text-gray-600">
                                                                <div className="flex items-center space-x-2">
                                                                    <div className="relative flex-1">
                                                                        <select
                                                                            name="Category"
                                                                            id={`category-${questionId}`}
                                                                            value={result.label || topClassification?.label || ""}
                                                                            onChange={(e) => {
                                                                              const newPercent = result.classifications.find(c => c.label === e.target.value)?.score * 100 || '0.0';
                                                                              setQuestionPercentages(prev => ({
                                                                                  ...prev,
                                                                                  [questionId]: newPercent.toFixed(1)
                                                                              }));
                                                                              handleCategoryChange(questionId, e.target.value)}}
                                                                            onClick={(e) => e.stopPropagation()}
                                                                            disabled={updatingQuestions.has(questionId)}
                                                                            className={`block w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                                                                                updatingQuestions.has(questionId)
                                                                                    ? 'bg-gray-100 opacity-50 cursor-not-allowed'
                                                                                    : needsFlag
                                                                                        ? 'bg-red-50 border-red-300'
                                                                                        : 'bg-white'
                                                                            }`}
                                                                        >
                                                                            <option value="Knowledge">Knowledge</option>
                                                                            <option value="Comprehension">Comprehension</option>
                                                                            <option value="Application">Application</option>
                                                                            <option value="Analysis">Analysis</option>
                                                                            <option value="Evaluation">Evaluation</option>
                                                                            <option value="Synthesis">Synthesis</option>
                                                                        </select>
                                                                        {updatingQuestions.has(questionId) && (
                                                                            <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75">
                                                                                <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                   
                                                                    {isManuallyChanged && (
                                                                        <span className="text-orange-600 text-xs font-medium">(edited)</span>
                                                                    )}
                                                                </div>
                                                            </td>

                                                            <td className="px-4 py-2 text-sm text-gray-600">
                                                                <span className={needsFlag ? 'text-red-600 font-medium' : ''}>
                                                                    {/* {topClassification ? `${confidence.toFixed(1)}%` : '-'} */}
                                                                    {currentPercent}%
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                            {/* Session Summary */}
                            <div className="bg-white rounded-lg shadow p-6">

                               <h3 className="text-xl font-semibold text-gray-900 mb-6">{selectedQuestion ? "Bloom Breakdown" : "Session Summary"}</h3> 

                               {selectedQuestion ? 
                                  

                                  <BloomLevels levels={questions.find(q => q._id === selectedQuestion)
                                    .classifications.map(classification => ({
                                      label: classification.label,
                                      confidence_score: classification.score,
                                      confidence_percentage: classification.score ? (classification.score * 100).toFixed(1) : '0%'
                                  }))} />
                                
                                : 
                                  summaryStats ? (
                                      <div className="space-y-4">
                                          {/* Key Metrics */}
                                          <div className="grid grid-cols-2 gap-4">
                                              <div className="bg-gray-50 rounded-lg p-4">
                                                  <div className="text-2xl font-bold text-gray-600">
                                                      {summaryStats.totalQuestions}
                                                  </div>
                                                  <div className="text-sm text-gray-600 font-medium">Total Questions</div>
                                              </div>
                                              
                                              <div className="bg-gray-50 rounded-lg p-4">
                                                  <div className="text-2xl font-bold text-gray-600">
                                                      {summaryStats.averageMark.toFixed(1)}
                                                  </div>
                                                  <div className="text-sm text-gray-600 font-medium">Average Mark</div>
                                              </div>
                                          </div>

                                          {/* Additional Stats */}
                                          <div className="space-y-3">
                                              <div className="flex justify-between items-center">
                                                  <span className="text-sm text-gray-600">Total Marks</span>
                                                  <span className="font-semibold text-gray-900">{summaryStats.totalMarks}</span>
                                              </div>
                                              
                                              <div className="flex justify-between items-center">
                                                  <span className="text-sm text-gray-600">Average Confidence</span>
                                                  <span className="font-semibold text-gray-900">{summaryStats.averageConfidence.toFixed(1)}%</span>
                                              </div>
                                              
                                              <div className="flex justify-between items-center">
                                                  <span className="text-sm text-gray-600">Categories Used</span>
                                                  <span className="font-semibold text-gray-900">{summaryStats.uniqueCategories}</span>
                                              </div>

                                              <div className="flex justify-between items-center">
                                                  <span className="text-sm text-gray-600">Manual Edits</span>
                                                  <span className="font-semibold text-yellow-700">{statistics?.flags?.reviewed || 0}</span>
                                              </div>
                                          </div>

                                          {/* Mark Distribution */}
                                          <div className="mt-6">
                                              <h4 className="text-sm font-medium text-gray-700 mb-3">Mark Distribution</h4>
                                              <div className="space-y-2">
                                                  {Object.entries(summaryStats.markRanges).map(([range, count]) => (
                                                      <div key={range} className="flex justify-between items-center">
                                                          <span className="text-sm text-gray-600">{range}</span>
                                                          <div className="flex items-center">
                                                              <span className="text-sm font-medium text-gray-900 mr-2">{count}</span>
                                                              <div className="w-16 bg-gray-200 rounded-full h-2">
                                                                  <div 
                                                                      className="bg-blue-600 h-2 rounded-full" 
                                                                      style={{ width: `${(count / summaryStats.totalQuestions) * 100}%` }}
                                                                  ></div>
                                                              </div>
                                                          </div>
                                                      </div>
                                                  ))}
                                              </div>
                                          </div>

                                          {/* Session Date */}
                                          {summaryStats.sessionDate && (
                                              <div className="pt-4 border-t border-gray-200">
                                                  <div className="text-xs text-gray-500">
                                                      Session Date: {new Date(summaryStats.sessionDate).toLocaleDateString()}
                                                  </div>
                                              </div>
                                          )}
                                      </div>
                                  ) : (
                                      <p className="text-gray-600">No summary data available.</p>
                                  )
                                }
 
                            </div>
                        </div>
                    </>
                )}

                {!mostRecentSession && !loading && (
                    <div className="bg-white rounded-lg shadow p-12 text-center">
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">No Sessions Found</h3>
                        <p className="text-gray-600">There are no analysis sessions available. Create some analyses to see the dashboard.</p>
                    </div>
                )}

                {/* Hidden printable report */}
                <div style={{ position: 'absolute', left: '-9999px', top: '-9999px', width: '210mm', minHeight: '297mm' }}>
                    <div ref={printRef} className="print-report" style={{ padding: '10px', fontFamily: 'Arial, sans-serif', width: '100%', backgroundColor: '#fff', color: '#000' }}>
                        {/* Header with logo and title */}
                        <div style={{ marginBottom: '20px', borderBottom: '2px solid #ddd', paddingBottom: '15px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                                <img src={logo} alt="BloomIQ Logo" style={{ width: '70px', height: 'auto', marginRight: '15px' }} />
                                <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 'bold', color: '#000', textAlign: 'center', flex: 1 }}>Session Analytics Report</h1>
                            </div>
                        </div>

                        {/* Summary Statistics */}
                        {summaryStats && (
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '15px' }}>
                                    <div style={{ textAlign: 'center', padding: '10px', backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px' }}>
                                        <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#000' }}>{summaryStats.totalQuestions}</div>
                                        <div style={{ fontSize: '11px', color: '#000' }}>Total Questions</div>
                                    </div>
                                    <div style={{ textAlign: 'center', padding: '10px', backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px' }}>
                                        <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#000' }}>{summaryStats.totalMarks}</div>
                                        <div style={{ fontSize: '11px', color: '#000' }}>Total Marks</div>
                                    </div>
                                    <div style={{ textAlign: 'center', padding: '10px', backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px' }}>
                                        <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#000' }}>{summaryStats.averageMark.toFixed(1)}</div>
                                        <div style={{ fontSize: '11px', color: '#000' }}>Average Mark</div>
                                    </div>
                                    <div style={{ textAlign: 'center', padding: '10px', backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px' }}>
                                        <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#000' }}>{summaryStats.averageConfidence.toFixed(1)}%</div>
                                        <div style={{ fontSize: '11px', color: '#000' }}>Average Confidence</div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Charts Section */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '25px' }}>
                            {/* Pie Chart */}
                            {pieData && pieData.pie_chart_data && pieData.pie_chart_data.length > 0 && (
                                <div style={{ width: '48%', textAlign: 'center' }}>
                                    <h3 style={{ fontSize: '14px', marginBottom: '10px', color: '#000', fontWeight: 'bold' }}>Marks Distribution by Category</h3>
                                    <div style={{ width: '100%', height: '300px' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={pieData.pie_chart_data}
                                                    cx="50%"
                                                    cy="50%"
                                                    labelLine={false}
                                                    label={({ percentage }) => `${percentage}%`}
                                                    outerRadius={85}
                                                    fill="#8884d8"
                                                    dataKey="marks"
                                                >
                                                    {pieData.pie_chart_data.map((_, index) => (
                                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                    ))}
                                                </Pie>
                                                <Legend
                                                    formatter={(value, entry) => entry.payload?.category ?? value}
                                                />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            )}

                            {/* Radar Chart */}
                            {radarData.length > 0 && (
                                <div style={{ width: '48%', textAlign: 'center' }}>
                                    <h3 style={{ fontSize: '14px', marginBottom: '10px', color: '#000', fontWeight: 'bold' }}>Actual vs Target Distribution</h3>
                                    <div style={{ width: '100%', height: '280px' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                                                <PolarGrid />
                                                <PolarAngleAxis dataKey="category" />
                                                <Radar
                                                    name="Actual"
                                                    dataKey="actual"
                                                    stroke="#10B981"
                                                    fill="#10B981"
                                                    fillOpacity={0.3}
                                                    strokeWidth={2}
                                                />
                                                <Radar
                                                    name={`Target (${selectedProfile})`}
                                                    dataKey="target"
                                                    stroke="#3B82F6"
                                                    fill="#3B82F6"
                                                    fillOpacity={0.1}
                                                    strokeWidth={2}
                                                    strokeDasharray="5 5"
                                                />
                                                <Legend />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Questions List */}
                        {sessionResults.length > 0 && (
                            <div>
                                <h2 style={{ fontSize: '16px', marginBottom: '12px', color: '#000', fontWeight: 'bold' }}>Question Details</h2>
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', color: '#000' }}>
                                    <thead>
                                        <tr style={{ backgroundColor: '#f0f0f0' }}>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'left', color: '#000', fontWeight: 'bold', width: '35px' }}>#</th>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'left', color: '#000', fontWeight: 'bold' }}>Question Text</th>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'left', color: '#000', fontWeight: 'bold', width: '50px' }}>Mark</th>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'left', color: '#000', fontWeight: 'bold', width: '90px' }}>Category</th>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'left', color: '#000', fontWeight: 'bold', width: '70px' }}>Confidence</th>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'left', color: '#000', fontWeight: 'bold', width: '60px' }}>Edited</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sessionResults.map((result, idx) => {
                                            const topClassification = result?.classifications && result.classifications[0];
                                            const confidence = topClassification ? topClassification.score * 100 : 0;
                                            const questionId = result?._id || idx;
                                            const sessionChanged = manuallyChangedQuestions.has(questionId);
                                            const backendChanged = result.flag === 1;
                                            const isManuallyChanged = sessionChanged || backendChanged;

                                            return (
                                                <tr key={questionId}>
                                                    <td style={{ border: '1px solid #000', padding: '6px', color: '#000' }}>{idx + 1}</td>
                                                    <td style={{ border: '1px solid #000', padding: '6px', color: '#000', wordWrap: 'break-word', lineHeight: '1.2' }}>
                                                        {result.clean_text || result.text || '-'}
                                                    </td>
                                                    <td style={{ border: '1px solid #000', padding: '6px', color: '#000' }}>{result.mark ?? '-'}</td>
                                                    <td style={{ border: '1px solid #000', padding: '6px', color: '#000' }}>
                                                        {result.label || topClassification?.label || '-'}
                                                    </td>
                                                    <td style={{ border: '1px solid #000', padding: '6px', color: '#000' }}>
                                                        {topClassification ? `${confidence.toFixed(1)}%` : '-'}
                                                    </td>
                                                    <td style={{ border: '1px solid #000', padding: '6px', color: '#000' }}>
                                                        {isManuallyChanged ? 'Yes' : 'No'}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Footer */}
                        <div style={{ marginTop: '20px', paddingTop: '15px', borderTop: '1px solid #000', textAlign: 'center', fontSize: '9px', color: '#000' }}>
                            Generated on {new Date().toLocaleDateString()} | BloomIQ Analytics Report
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}