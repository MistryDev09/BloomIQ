# BloomIQ 
https://gitlab.cs.uct.ac.za/mstdev001/bloomiq
## Members

- Ethan Pillay (PLLALL003)
- Devak Mistry (MSTDEV001)
- Nathan Del Fava (DLFNAT001)

##  Features

###  Core Functionality
- **Automated Bloom's Taxonomy Classification**: AI-powered analysis of test questions
- **PDF Processing & Highlighting**: Upload and interactively highlight PDF documents
- **Question Extraction**: Automatic extraction of questions from PDF documents
- **Confidence Scoring**: AI confidence levels for all classifications
- **Multi-Category Analysis**: Support for all 6 Bloom's Taxonomy levels

###  Analytics & Reporting
- **Interactive Dashboard**: Real-time analytics with charts and graphs
- **Target vs Actual Analysis**: Compare distributions against educational profiles
- **Session Management**: Track and manage multiple analysis sessions
- **Export Capabilities**: Print-friendly reports and data export
- **Confidence Sensitivity Controls**: Adjustable thresholds for flagging low-confidence results

###  User Experience
- **Drag & Drop Interface**: Easy PDF upload and question input
- **Real-time Updates**: Live classification and analysis updates
- **Responsive Design**: Works on desktop and mobile devices
- **Session Persistence**: Resume work across browser sessions

##  System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │   Database      │
│   (React/TS)    │◄──►│  (Flask/Python) │◄──►│   (MongoDB)     │
│                 │    │                 │    │                 │
│ • PDF Viewer    │    │ • AI Models     │    │ • Documents     │
│ • Analytics     │    │ • Text Processing│    │ • Sessions      │
│ • Charts        │    │ • Classification │    │ • Analytics     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

##  Prerequisites

### System Requirements
- **Node.js**: v18+ (for frontend)
- **Python**: 3.8+ (for backend)
- **MongoDB**: v5.0+ (for database)



##  Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd bloomiq
```

### 2. Backend Setup

#### Install Python Dependencies
```bash
cd backend
pip install -r requirements.txt
```

Best Practice: Install a virtual environment
```bash
# Create virtual environment
python3 -m venv venv

# Activate it
source venv/bin/activate  # On macOS/Linux

# Install requirements
pip install -r requirements.txt

# Run your app
python flask_server.py

# When done
deactivate
```

#### Start MongoDB
```bash
# Install MongoDB Community Edition
# macOS (using Homebrew)
brew install mongodb-community
brew services start mongodb-community

# Ubuntu/Debian
sudo apt update
sudo apt install mongodb
sudo systemctl start mongod

# Windows
# Download and install from https://www.mongodb.com/try/download/community
```


#### Download AI Models
The application will automatically download required models on first run:

**Note**: First startup may take 5-10 minutes for model downloads.

### 3. Frontend Setup

#### Install Node.js Dependencies
```bash
cd frontend/apps/bloom-iq-demo
npm install
```

#### Install React PDF Highlighter
```bash
cd ../../packages/react-pdf-highlighter
npm install
npm run build
```

##  Usage

### Starting the Application

#### 1. Start Backend Server
```bash
cd backend
python flask_server.py
```
Backend will be available at: `http://localhost:5001`

#### 2. Start Frontend Development Server
```bash
cd frontend/apps/bloom-iq-demo
npm run dev
```
Frontend will be available at: `http://localhost:3003`

###  Basic Workflow

#### Analyzing Questions
1. **Open BloomIQ** in your browser
2. **Input text** directly or **upload a PDF**
3. **Review classifications** with confidence scores
4. **Adjust categories** manually if needed
5. **View analytics** on the dashboard

#### PDF Analysis
1. **Drag & drop** or **select PDF file**
2. **Navigate to PDF viewer** (automatic)
3. **Highlight text** to extract questions
4. **Review extracted questions**
5. **Analyze with Bloom's Taxonomy**

#### Analytics Dashboard
1. **Click "Analytics"** from any session
2. **Review distribution charts**
3. **Compare against target profiles**
4. **Adjust sensitivity settings**
5. **Export/print reports**

###  Educational Profiles

The system includes pre-configured profiles:
- **1st Year**: Heavy emphasis on Knowledge/Comprehension
- **2nd Year**: Balanced across middle levels
- **3rd Year**: Focus on Analysis/Evaluation/Creation

**Custom profiles** can be created in the Settings panel.

##  API Endpoints

### Document Management
- `POST /create_bloom_document` - Create new analysis session
- `GET /get_questions_from_document` - Retrieve questions
- `POST /update_single_question` - Update question classification
- `DELETE /delete_document` - Remove session

### Analytics
- `POST /get_pie_chart` - Distribution data for charts
- `POST /get_statistics` - Detailed analytics data
- `GET /session_previews` - List all sessions

### Text Processing
- `POST /add_question_to_document` - Add new question
- Various internal AI processing endpoints

##  Project Structure

```
bloomiq/
├── backend/                    # Python Flask backend
│   ├── flask_server.py        # Main server application
│   ├── DBcomunicator.py       # Database operations
│   ├── Model_Manager.py       # AI model management
│   ├── Stats_Manager.py       # Analytics processing
│   ├── text_Manager.py        # Text processing utilities
│   └── requirements.txt       # Python dependencies
│
├── frontend/                   # React TypeScript frontend
│   ├── apps/bloom-iq-demo/   # Main application
│   │   ├── src/
│   │   │   ├── pages/        # Main pages (Home, Analytics, PDF)
│   │   │   ├── components/   # Reusable components
│   │   │   ├── data/         # Mock data and types
│   │   │   └── assets/       # Images, PDFs, styles
│   │   └── package.json      # Frontend dependencies
│   │
│   └── packages/             # Local packages
│       └── react-pdf-highlighter/  # PDF viewing component
│
├── node_modules/              # Root dependencies
├── package.json              # Root package file
└── README.md                 # This file
```

##  Development

### Frontend Development
```bash
cd frontend/apps/bloom-iq-demo
npm run dev          # Start development server
npm run build        # Build for production
npm run lint         # Run linter
npm run format       # Format code
npm run test         # Run tests
```

### Backend Development
```bash
cd backend
python flask_server.py    # Start server
# Hot reload is enabled in debug mode
```


##  Troubleshooting

### Common Issues

#### Frontend Won't Start
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```


#### Database Connection Failed
- Check MongoDB is running: `mongosh`
- Verify connection string in `DBcomunicator.py`
- Check firewall settings

#### PDF Upload Not Working
- Verify file is valid PDF
- Check file size limits
- Clear browser cache

#### Analytics Not Loading
- Check backend server is running
- Verify database has data
- Check browser console for errors


### Error Messages

#### "405 Method Not Allowed"
- Check API endpoint methods match
- Verify CORS configuration

#### "Network Error"
- Backend server not running
- Port conflicts (5001 already in use)
- Firewall blocking connections

