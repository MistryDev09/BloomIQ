import React, { useState, useEffect } from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';

const COLORS = [
  '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444', '#EC4899',
  '#8B5A2B', '#6B7280', '#84CC16', '#F97316'
];

export function Analytics() {
    const [mostRecentSession, setMostRecentSession] = useState(null);
    const [pieData, setPieData] = useState(null);
    const [statistics, setStatistics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [sessionIdInput, setSessionIdInput] = useState('');

    useEffect(() => {
        fetchMostRecentSession();
    }, []);

    const fetchMostRecentSession = async () => {
        setLoading(true);
        setError('');
        
        try {
            const response = await fetch('http://localhost:5001/api/sessions?limit=1');
            const data = await response.json();
            
            if (data.sessions && data.sessions.length > 0) {
                const recentSession = data.sessions[0];
                setMostRecentSession(recentSession);
                await fetchAnalyticsData(recentSession.session_id);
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

    const fetchAnalyticsData = async (sessionId) => {
        try {
            console.log('Fetching analytics data for session ID:', sessionId);
            const [pieResponse, statsResponse, sessionResponse] = await Promise.all([
                fetch(`http://localhost:5001/api/session/${sessionId}/pie-chart`),
                fetch(`http://localhost:5001/api/session/${sessionId}/statistics`),
                fetch(`http://localhost:5001/api/session/${sessionId}`)
            ]);

            if (!pieResponse.ok || !statsResponse.ok || !sessionResponse.ok) {
                const errors = [];
                if (!pieResponse.ok) errors.push(`pie-chart status ${pieResponse.status}`);
                if (!statsResponse.ok) errors.push(`statistics status ${statsResponse.status}`);
                if (!sessionResponse.ok) errors.push(`session status ${sessionResponse.status}`);
                throw new Error('Failed to fetch analytics data: ' + errors.join(', '));
            }

            const pie = await pieResponse.json();
            const stats = await statsResponse.json();
            const sessionData = await sessionResponse.json();

            setPieData(pie);
            setStatistics({ ...stats, sessionData });
            setMostRecentSession(sessionData);
        } catch (err) {
            setError('Failed to fetch analytics data');
            console.error('Error fetching analytics:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleLoadSession = async (sessionId) => {
        if (!sessionId.trim()) return;

        setLoading(true);
        setError('');

        try {
            await fetchAnalyticsData(sessionId.trim());
            setSessionIdInput('');
        } catch (err) {
            setError(`Failed to load session ${sessionId}`);
            console.error('Error loading session:', err);
            setLoading(false);
        }
    };

    const sessionResults = statistics?.sessionData?.results ?? [];
    
    // Category normalization mapping
    const categoryMapping = {
        'Knowledge': 'Remember',
        'Remember': 'Remember',
        'Comprehension': 'Understand',
        'Understand': 'Understand',
        'Application': 'Apply',
        'Apply': 'Apply',
        'Analyze': 'Analyze',
        'Analysis': 'Analyze',
        'Evaluation': 'Evaluate',
        'Evaluate': 'Evaluate',
        'Create': 'Create',
        'Synthesis': 'Create'
    };

    // Normalize category name
    const normalizeCategory = (category) => {
        return categoryMapping[category] || category;
    };

    // Target percentages state - standardized names
    const [targetPercentages, setTargetPercentages] = useState({
        'Remember': 15,
        'Understand': 20,
        'Apply': 25,
        'Analyze': 20,
        'Evaluate': 10,
        'Create': 10
    });

    // Sensitivity threshold state
    const [sensitivity, setSensitivity] = useState(85);
    
    // State to track which questions are being updated
    const [updatingQuestions, setUpdatingQuestions] = useState(new Set());
    
    // Calculate summary statistics
    const calculateSummaryStats = () => {
        if (!sessionResults.length) return null;

        const totalQuestions = sessionResults.length;
        const totalMarks = sessionResults.reduce((sum, result) => sum + (result.mark || 0), 0);
        const averageMark = totalMarks / totalQuestions;
        
        // Calculate confidence statistics
        const confidenceScores = sessionResults
            .map(result => result?.classifications?.[0]?.confidence_score)
            .filter(score => score !== undefined);
        
        const averageConfidence = confidenceScores.length > 0 
            ? confidenceScores.reduce((sum, score) => sum + score, 0) / confidenceScores.length
            : 0;

        // Get unique categories from selected_category field
        const categories = new Set();
        sessionResults.forEach(result => {
            const category = result?.selected_category || result?.classifications?.[0]?.label;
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

    // Calculate radar chart data
    const calculateRadarData = () => {
        if (!pieData?.pie_chart_data) return [];

        // Group actual data by normalized category names, combining duplicates
        const normalizedActualData = {};
        pieData.pie_chart_data.forEach(item => {
            const normalizedName = normalizeCategory(item.category);
            if (normalizedActualData[normalizedName]) {
                normalizedActualData[normalizedName] += item.percentage;
            } else {
                normalizedActualData[normalizedName] = item.percentage;
            }
        });
        
        // Use the standardized category names
        const standardCategories = Object.keys(targetPercentages);
        
        return standardCategories.map(category => {
            return {
                category,
                actual: normalizedActualData[category] || 0,
                target: targetPercentages[category] || 0
            };
        });
    };

    const radarData = calculateRadarData();

    const handleTargetChange = (category, value) => {
        const numValue = Math.max(0, Math.min(100, parseFloat(value) || 0));
        setTargetPercentages(prev => ({
            ...prev,
            [category]: numValue
        }));
    };

    // Handle category change for a specific question
    const handleCategoryChange = async (textIndex, newCategory) => {
        if (!mostRecentSession?.session_id) return;

        // Add this question to the updating set
        setUpdatingQuestions(prev => new Set(prev).add(textIndex));

        try {
            const response = await fetch(
                `http://localhost:5001/api/session/${mostRecentSession.session_id}/question/${textIndex}/category`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ category: newCategory })
                }
            );

            if (response.ok) {
                // Refresh all the analytics data to reflect the change
                await fetchAnalyticsData(mostRecentSession.session_id);
            } else {
                const errorData = await response.json();
                console.error('Failed to update category:', errorData);
                setError('Failed to update category. Please try again.');
            }
        } catch (err) {
            console.error('Error updating category:', err);
            setError('Failed to update category. Please try again.');
        } finally {
            // Remove this question from the updating set
            setUpdatingQuestions(prev => {
                const newSet = new Set(prev);
                newSet.delete(textIndex);
                return newSet;
            });
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold text-gray-900 mb-8">Analytics Dashboard</h1>

                {/* Session ID Input Section */}
                <div className="bg-white rounded-lg shadow p-6 mb-8">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Load Specific Session</h3>
                    <div className="flex space-x-4 items-end">
                        <div className="flex-1">
                            <label htmlFor="sessionId" className="block text-sm font-medium text-gray-700 mb-2">
                                Session ID
                            </label>
                            <input
                                type="text"
                                id="sessionId"
                                value={sessionIdInput}
                                onChange={(e) => setSessionIdInput(e.target.value)}
                                placeholder="Enter session ID..."
                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                        <button
                            onClick={() => handleLoadSession(sessionIdInput)}
                            disabled={!sessionIdInput.trim() || loading}
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                        >
                            Load Session
                        </button>
                        <button
                            onClick={fetchMostRecentSession}
                            disabled={loading}
                            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                        >
                            Load Recent
                        </button>
                    </div>
                    {mostRecentSession && (
                        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-sm text-blue-800">
                                <span className="font-medium">Current Session:</span> {mostRecentSession.session_id}
                                {mostRecentSession.created_at && (
                                    <span className="ml-2 text-blue-600">
                                        ({new Date(mostRecentSession.created_at).toLocaleDateString()})
                                    </span>
                                )}
                            </p>
                        </div>
                    )}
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
                                    <ResponsiveContainer width="100%" height={400}>
                                        <PieChart>
                                            <Pie
                                                data={pieData.pie_chart_data}
                                                cx="50%"
                                                cy="50%"
                                                labelLine={false}
                                                label={({ percentage }) => `${percentage}%`}
                                                outerRadius={120}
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
                                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                                            <PolarGrid />
                                            <PolarAngleAxis dataKey="category" className="text-xs" />
                                            <Radar
                                                name="Actual"
                                                dataKey="actual"
                                                stroke="#10B981"
                                                fill="#10B981"
                                                fillOpacity={0.3}
                                                strokeWidth={2}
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
                                <div className="flex items-center justify-between mb-4">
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
                                    defaultValue="1st year"
                                >
                                    <option value="1st year">1st Year</option>
                                    <option value="2nd year">2nd Year</option>
                                    <option value="3rd year">3rd Year</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                            {/* Question Breakdown */}
                            <div className="bg-white rounded-lg shadow p-6 lg:col-span-2">
                                <h3 className="text-xl font-semibold text-gray-900 mb-6">Question Breakdown</h3>

                                {sessionResults.length === 0 ? (
                                    <p className="text-gray-600">No questions available for this session.</p>
                                ) : (
                                    <div className="overflow-x-auto">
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
                                                    const topClassification = result?.classifications && result.classifications[0];
                                                    const confidence = topClassification ? topClassification.confidence_score * 100 : 0;
                                                    const needsFlag = confidence < sensitivity;
                                                    const key = result?.text_index ?? idx;
                                                    return (
                                                        <tr key={key} className={needsFlag ? 'bg-red-50' : ''}>
                                                            <td className="px-4 py-2 text-sm text-gray-500">{idx + 1}</td>
                                                            <td className="px-4 py-2 text-sm text-gray-900 break-words max-w-[60ch]">
                                                                <div className="flex items-center space-x-2">
                                                                    <span>{result.clean_text || result.text || '-'}</span>
                                                                    {needsFlag && (
                                                                        <svg 
                                                                            className="w-4 h-4 text-red-500 flex-shrink-0" 
                                                                            fill="currentColor" 
                                                                            viewBox="0 0 20 20"
                                                                        >
                                                                            <path fillRule="evenodd" d="M3 6a3 3 0 013-3h10a1 1 0 01.8 1.6L14.25 8l2.55 3.4A1 1 0 0116 13H6a1 1 0 00-1 1v3a1 1 0 11-2 0V6z" clipRule="evenodd" />
                                                                        </svg>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-2 text-sm text-gray-600">{result.mark ?? '-'}</td>
                                                            <td className="px-4 py-2 text-sm text-gray-600">
                                                                {needsFlag ? (
                                                                    <div className="relative">
                                                                        <select 
                                                                            name="Category" 
                                                                            id={`category-${result.text_index ?? idx}`}
                                                                            value={result.selected_category || topClassification?.label || ""}
                                                                            onChange={(e) => handleCategoryChange(result.text_index ?? idx, e.target.value)}
                                                                            disabled={updatingQuestions.has(result.text_index ?? idx)}
                                                                            className={`block w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                                                                                updatingQuestions.has(result.text_index ?? idx) 
                                                                                    ? 'bg-gray-100 opacity-50 cursor-not-allowed' 
                                                                                    : result.category_manually_changed 
                                                                                        ? 'bg-white' 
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
                                                                        {updatingQuestions.has(result.text_index ?? idx) && (
                                                                            <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75">
                                                                                <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    <span className={result.category_manually_changed ? 'text-yellow-700 font-medium' : ''}>
                                                                        {result.selected_category || topClassification?.label || '-'}
                                                                        {result.category_manually_changed && (
                                                                            <span className="ml-1 text-xs text-yellow-600">(edited)</span>
                                                                        )}
                                                                    </span>
                                                                )}
                                                            </td>

                                                            <td className="px-4 py-2 text-sm text-gray-600">
                                                                <span className={needsFlag ? 'text-red-600 font-medium' : ''}>
                                                                    {topClassification ? `${confidence.toFixed(1)}%` : '-'}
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
                                <h3 className="text-xl font-semibold text-gray-900 mb-6">Session Summary</h3>
                                
                                {summaryStats ? (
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

                                            {statistics?.overview?.manually_changed !== undefined && (
                                                <div className="flex justify-between items-center">
                                                    <span className="text-sm text-gray-600">Manual Edits</span>
                                                    <span className="font-semibold text-yellow-700">{statistics.overview.manually_changed}</span>
                                                </div>
                                            )}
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
                                )}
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
            </div>
        </div>
    );
}