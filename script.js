document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM Content Loaded. Initializing...');

    // --- Chatbot Core Elements ---
    const chatWindow = document.getElementById('chat-window');
    const userAnswerInput = document.getElementById('user-answer');
    const submitButton = document.getElementById('submit-button');
    const nextQuestionButton = document.getElementById('next-question-button');
    const hintButton = document.getElementById('hint-button');
    const progressBarFill = document.getElementById('progress-bar-fill');
    const progressText = document.getElementById('progress-text');
    const optionsContainer = document.getElementById('options-container'); // For MCQ options

    // --- Feature 1: Streak Tracker Elements (in stats-panel) ---
    const streakTracker = document.getElementById('streak-tracker');

    // --- Feature 2: Date and Time Elements (in header) ---
    const currentDateTimeSpan = document.getElementById('current-datetime');

    // --- Feature 3: Chatbot Name Elements (in header & settings) ---
    const displayChatbotName = document.getElementById('display-chatbot-name');
    const settingsButton = document.getElementById('settings-button'); // Circle icon
    const settingsPanel = document.getElementById('settings-panel'); // The floating panel
    const closeSettingsButton = document.getElementById('close-settings');
    const chatbotNameInput = document.getElementById('chatbot-name-input');
    const saveNameButton = document.getElementById('save-name-button');

    // --- Feature 4: Theme Toggle Elements ---
    const themeToggleSidebar = document.getElementById('theme-toggle-sidebar'); // Circle icon
    const themeToggleSettings = document.getElementById('theme-toggle-settings'); // Button inside settings panel

    // --- Feature 5: Previous Scores Elements ---
    const previousScoresSidebarItem = document.getElementById('previous-scores-sidebar-item');
    const liveStatsView = document.getElementById('live-stats-view'); // Contains accuracy gauge, streak, percentile
    const historicalScoresView = document.getElementById('historical-scores-view'); // Contains previous scores list
    const previousScoresList = document.getElementById('previous-scores-list');
    const statsPanelHeader = document.getElementById('stats-panel-header');
    const accuracyGauge = document.getElementById('accuracy-gauge'); // Inside liveStatsView

    // --- Sidebar items (buttons) ---
    const aptitudeSidebarItem = document.getElementById('aptitude-sidebar-item');
    const companySearchButton = document.getElementById('company-search-button'); // This is a circle-icon
    const allSidebarItems = document.querySelectorAll('.sidebar-item'); // For aptitude, previous scores, AI chat

    // --- Company Search Panel Elements ---
    const companySearchPanel = document.getElementById('company-search-panel'); // The floating panel
    const closeCompanySearchButton = document.getElementById('close-company-search');
    const companyNameInput = document.getElementById('company-name-input');
    const searchCompanyButton = document.getElementById('search-company-button');
    const companyDetailsOutput = document.getElementById('company-details-output');

    // --- NEW ELEMENTS FOR GEMINI CHAT & UI TOGGLING ---
    const aiChatSidebarItem = document.getElementById('ai-chat-sidebar-item'); // New sidebar item for AI Chat
    const aiChatInputArea = document.getElementById('ai-chat-input-area'); // New input area for AI chat
    const geminiChatInput = document.getElementById('gemini-chat-input');
    const geminiSendButton = document.getElementById('gemini-send-button');
    
    // Existing Quiz Input Area & Progress Bar (for toggling)
    const quizInputArea = document.getElementById('quiz-input-area');
    const quizProgressArea = document.getElementById('quiz-progress-area'); // The div containing the progress bar


    let questions = [];
    let companies = []; // Array to store company data
    let askedQuestionIndices = new Set();
    let currentQuestion = null;
    let correctAnswers = 0;
    let totalAttemptedQuestions = 0;
    let currentStreak = 0;
    let quizActive = true; // Tracks if the quiz mode is active

    let previousQuizzes = JSON.parse(localStorage.getItem('previousQuizzes')) || [];

    // --- Helper function to update Date and Time ---
    function updateDateTime() {
        const now = new Date();
        const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' };
        if (currentDateTimeSpan) {
            currentDateTimeSpan.textContent = now.toLocaleDateString('en-US', options);
        }
    }
    setInterval(updateDateTime, 1000);
    updateDateTime();

    // --- Chatbot Name Logic ---
    let chatbotName = localStorage.getItem('chatbotName') || 'PLACEMENTCHATBOT';
    if (displayChatbotName) {
        displayChatbotName.textContent = chatbotName;
    }

    function saveChatbotName() {
        if (!chatbotNameInput || !displayChatbotName || !settingsPanel) return;
        const newName = chatbotNameInput.value.trim();
        if (newName) {
            chatbotName = newName;
            displayChatbotName.textContent = newName;
            localStorage.setItem('chatbotName', newName);
            addChatBubble(`My name is now ${chatbotName}!`, 'ai');
            settingsPanel.classList.remove('active');
        } else {
            alert('Chatbot name cannot be empty!');
        }
    }

    // --- Settings Panel Logic ---
    if (settingsButton && settingsPanel) {
        settingsButton.addEventListener('click', () => {
            hideAllFloatingPanels(); // Hide other floating panels
            settingsPanel.classList.add('active'); // Show settings panel
            if (chatbotNameInput) {
                chatbotNameInput.value = chatbotName;
            }
            // No sidebar item to activate for settings button in your current HTML
        });
    }

    if (closeSettingsButton && settingsPanel) {
        closeSettingsButton.addEventListener('click', () => {
            settingsPanel.classList.remove('active');
        });
    }

    if (saveNameButton) {
        saveNameButton.addEventListener('click', saveChatbotName);
    }

    // --- Theme Toggle Logic ---
    let currentTheme = localStorage.getItem('theme') || 'dark-theme';
    document.body.classList.add(currentTheme);

    function updateThemeToggleIcons() {
        if (themeToggleSidebar) {
            themeToggleSidebar.innerHTML = currentTheme === 'light-theme' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
        }
        if (themeToggleSettings) {
            themeToggleSettings.innerHTML = currentTheme === 'light-theme' ? '<i class="fas fa-sun"></i> Light / <i class="fas fa-moon"></i> Dark' : '<i class="fas fa-moon"></i> Dark / <i class="fas fa-sun"></i> Light';
        }
    }
    updateThemeToggleIcons();

    function toggleTheme() {
        if (document.body.classList.contains('dark-theme')) {
            document.body.classList.remove('dark-theme');
            document.body.classList.add('light-theme');
            currentTheme = 'light-theme';
        } else {
            document.body.classList.remove('light-theme');
            document.body.classList.add('dark-theme');
            currentTheme = 'dark-theme';
        }
        localStorage.setItem('theme', currentTheme);
        updateThemeToggleIcons();
    }

    if (themeToggleSidebar) themeToggleSidebar.addEventListener('click', toggleTheme);
    if (themeToggleSettings) themeToggleSettings.addEventListener('click', toggleTheme);

    // --- Chat Bubble Display Function ---
    function addChatBubble(message, type) {
        if (!chatWindow) {
            console.warn('Chat window element not found.');
            return;
        }
        const bubble = document.createElement('div');
        bubble.classList.add('chat-bubble', `${type}-bubble`);
        if (type === 'ai') {
            bubble.innerHTML = `<span class="chatbot-bubble-name">${chatbotName}:</span> ${message}`;
        } else {
            bubble.textContent = message;
        }
        chatWindow.appendChild(bubble);
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    // --- Gemini AI Integration (using local backend) ---
    async function sendToGemini(message) {
        addChatBubble(message, 'user'); // Display user's message immediately
        if (geminiChatInput) geminiChatInput.value = ''; // Clear the input field
        if (geminiSendButton) geminiSendButton.disabled = true; // Disable button to prevent quick double-sends
        if (geminiChatInput) geminiChatInput.disabled = true; // Disable input while waiting for AI

        try {
            const backendUrl = 'http://localhost:3000/ask-gemini'; // Your local backend URL

            const response = await fetch(backendUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ message: message }) // Send the user's message as JSON
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.details || `Server error: ${response.status}`);
            }

            const data = await response.json();
            addChatBubble(data.reply, 'ai'); // Display Gemini's generated response
        } catch (error) {
            console.error('Error sending message to local Gemini backend:', error);
            addChatBubble(`Sorry, I couldn't connect to the AI at the moment. Please ensure the backend server is running. (${error.message})`, 'ai');
        } finally {
            if (geminiSendButton) geminiSendButton.disabled = false;
            if (geminiChatInput) geminiChatInput.disabled = false;
            if (geminiChatInput) geminiChatInput.focus(); // Put the cursor back in the input for easy typing
        }
    }

    // --- Quiz Core Functions ---
    async function loadQuestions() {
        try {
            const response = await fetch('questions.json');
            questions = await response.json();
            console.log('Questions loaded successfully:', questions);
            // Initial message handled by activateAptitudeMode
        } catch (error) {
            console.error('Error loading questions:', error);
            addChatBubble('Error loading questions. Please try again later.', 'ai');
        }
    }

    function resetQuizState() {
        askedQuestionIndices.clear();
        currentQuestion = null;
        correctAnswers = 0;
        totalAttemptedQuestions = 0;
        currentStreak = 0;
        quizActive = true; // Ensure quiz is active when starting a quiz

        if (submitButton) submitButton.disabled = false;
        if (hintButton) hintButton.disabled = false;
        if (nextQuestionButton) nextQuestionButton.disabled = true;

        updateProgress();
    }

    function askRandomQuestion() {
        if (questions.length === 0) {
            addChatBubble("No questions loaded. Please check questions.json.", 'ai');
            return;
        }

        if (askedQuestionIndices.size === questions.length) {
            addChatBubble("You've completed all questions! Well done!", 'ai');
            endQuizSession();
            return;
        }

        let randomIndex;
        do {
            randomIndex = Math.floor(Math.random() * questions.length);
        } while (askedQuestionIndices.has(randomIndex));

        askedQuestionIndices.add(randomIndex);
        currentQuestion = questions[randomIndex];

        addChatBubble(`${currentQuestion.type.toUpperCase()} Question: ${currentQuestion.question}`, 'ai');

        if (optionsContainer) optionsContainer.innerHTML = ''; // Clear previous options
        if (currentQuestion.options && currentQuestion.options.length > 0) {
            // If it's an MCQ, hide text input/submit and show options
            if (userAnswerInput) userAnswerInput.style.display = 'none';
            if (submitButton) submitButton.style.display = 'none';
            if (hintButton) hintButton.style.display = 'none';
            if (optionsContainer) {
                optionsContainer.style.display = 'flex'; // Show options container
                optionsContainer.classList.add('action-buttons'); // Add styling if needed
            }

            currentQuestion.options.forEach((option, index) => {
                const optionButton = document.createElement('button');
                optionButton.classList.add('btn', 'btn-option');
                optionButton.textContent = `${String.fromCharCode(65 + index)}. ${option}`;
                optionButton.onclick = () => handleOptionSelection(option, String.fromCharCode(65 + index));
                if (optionsContainer) optionsContainer.appendChild(optionButton);
            });
        } else {
            // If it's a text input question, show text input/submit and hide options
            if (userAnswerInput) userAnswerInput.style.display = 'block';
            if (submitButton) submitButton.style.display = 'block';
            if (hintButton) hintButton.style.display = 'block';
            if (optionsContainer) {
                optionsContainer.style.display = 'none';
                optionsContainer.classList.remove('action-buttons');
            }
        }

        if (userAnswerInput) userAnswerInput.value = ''; // Clear user input
        if (submitButton) submitButton.disabled = false;
        if (hintButton) hintButton.disabled = false;
        if (nextQuestionButton) nextQuestionButton.disabled = true;
        updateProgress();
    }

    function handleOptionSelection(selectedOptionText, selectedOptionLetter) {
        if (!currentQuestion || !quizActive) return;

        addChatBubble(`My answer: ${selectedOptionLetter}. ${selectedOptionText}`, 'user');
        totalAttemptedQuestions++;

        if (selectedOptionLetter.toLowerCase() === currentQuestion.answer.toLowerCase()) {
            addChatBubble("That's correct! 🎉", 'ai');
            correctAnswers++;
            currentStreak++;
        } else {
            let correctOptionText = '';
            if (currentQuestion.options && currentQuestion.options.length > 0) {
                const correctOptionIndex = currentQuestion.answer.toLowerCase().charCodeAt(0) - 97;
                if (correctOptionIndex >= 0 && correctOptionIndex < currentQuestion.options.length) {
                    correctOptionText = currentQuestion.options[correctOptionIndex];
                }
            }
            addChatBubble(`Oops, not quite. The correct answer was: ${currentQuestion.answer}${correctOptionText ? `. ${correctOptionText}` : ''}`, 'ai');
            currentStreak = 0;
        }

        if (optionsContainer) {
            Array.from(optionsContainer.children).forEach(btn => btn.disabled = true); // Disable all option buttons
        }

        if (nextQuestionButton) nextQuestionButton.disabled = false;
        updateProgress();
    }

    function updateProgress() {
        if (!progressBarFill || !progressText || !accuracyGauge || !streakTracker) return;

        const completionPercentage = questions.length > 0 ? (askedQuestionIndices.size / questions.length) * 100 : 0;
        progressBarFill.style.width = `${completionPercentage}%`;
        progressText.textContent = `Quiz Completion: ${Math.round(completionPercentage)}%`;

        if (totalAttemptedQuestions > 0) {
            const accuracy = (correctAnswers / totalAttemptedQuestions) * 100;
            accuracyGauge.textContent = `${Math.round(accuracy)}%`;
        } else {
            accuracyGauge.textContent = '0%';
        }
        streakTracker.textContent = currentStreak;
    }

    if (submitButton) {
        submitButton.addEventListener('click', () => {
            if (!currentQuestion || !quizActive || !userAnswerInput || !submitButton || !hintButton || !nextQuestionButton) return;
            const userAnswer = userAnswerInput.value.trim();
            if (userAnswer === '') {
                addChatBubble("Please type an answer before submitting.", 'ai');
                return;
            }
            addChatBubble(userAnswer, 'user');
            totalAttemptedQuestions++;
            if (userAnswer.toLowerCase() === currentQuestion.answer.toLowerCase()) {
                addChatBubble("That's correct! 🎉", 'ai');
                correctAnswers++;
                currentStreak++;
            } else {
                addChatBubble(`Oops, not quite. The answer was: ${currentQuestion.answer}`, 'ai');
                currentStreak = 0;
            }
            submitButton.disabled = true;
            hintButton.disabled = true;
            nextQuestionButton.disabled = false;
            updateProgress();
        });
    }

    if (nextQuestionButton) {
        nextQuestionButton.addEventListener('click', () => {
            if (!quizActive) return;
            nextQuestionButton.disabled = true;
            askRandomQuestion();
        });
    }

    if (hintButton) {
        hintButton.addEventListener('click', () => {
            if (!currentQuestion || !quizActive) return;
            addChatBubble(`Hint: Think about ${currentQuestion.type} concepts.`, 'ai');
        });
    }

    function saveQuizResult() {
        const finalAccuracy = totalAttemptedQuestions > 0 ? (correctAnswers / totalAttemptedQuestions) * 100 : 0;
        const quizResult = {
            category: 'General Aptitude',
            date: new Date().toLocaleString(),
            score: `${correctAnswers}/${totalAttemptedQuestions}`,
            accuracy: `${Math.round(finalAccuracy)}%`,
            totalQuestions: questions.length,
            questionsAnswered: askedQuestionIndices.size
        };
        previousQuizzes.push(quizResult);
        localStorage.setItem('previousQuizzes', JSON.stringify(previousQuizzes));
        console.log("Quiz result saved:", quizResult);
    }

    function endQuizSession() {
        quizActive = false;
        saveQuizResult();
        addChatBubble("Quiz session ended. Check your 'Previous Scores' for details or start a new quiz by clicking Aptitude!", 'ai');
        // Hide quiz-related inputs/buttons when quiz ends
        if (quizInputArea) quizInputArea.style.display = 'none';
        if (optionsContainer) optionsContainer.style.display = 'none'; // Hide options container too
        if (quizProgressArea) quizProgressArea.style.display = 'none'; // Hide progress bar
    }

    // --- Previous Scores Display ---
    function displayPreviousScores() {
        hideAllContentAreas(); // Hide chat, quiz input, AI chat input
        hideAllFloatingPanels(); // Hide settings, company search

        if (historicalScoresView) historicalScoresView.style.display = 'block';
        if (liveStatsView) liveStatsView.style.display = 'none'; // Hide live stats when showing historical
        if (statsPanelHeader) statsPanelHeader.textContent = 'PAST QUIZ RESULTS';

        if (previousScoresList) previousScoresList.innerHTML = ''; // Clear previous list

        if (previousQuizzes.length === 0) {
            if (previousScoresList) previousScoresList.innerHTML = '<p class="no-scores-message">No past quizzes found. Complete a quiz to see results here!</p>';
            return;
        }

        // Display scores, newest first
        [...previousQuizzes].reverse().forEach((quiz) => { // Using spread to create a copy before reversing
            const scoreItem = document.createElement('div');
            scoreItem.classList.add('score-item');
            scoreItem.innerHTML = `
                <p class="score-category">${quiz.category}</p>
                <p>Score: <span class="score-value">${quiz.score}</span></p>
                <p>Accuracy: <span class="score-value">${quiz.accuracy}</span></p>
                <p>Questions Answered: ${quiz.questionsAnswered} / ${quiz.totalQuestions}</p>
                <p class="score-date">${quiz.date}</p>
            `;
            if (previousScoresList) previousScoresList.appendChild(scoreItem); // Append to keep order
        });
    }

    // --- Helper function to hide all major input/content areas ---
    function hideAllContentAreas() {
        if (quizInputArea) quizInputArea.style.display = 'none';
        if (aiChatInputArea) aiChatInputArea.style.display = 'none';
        if (quizProgressArea) quizProgressArea.style.display = 'none';
        if (liveStatsView) liveStatsView.style.display = 'none';
        if (historicalScoresView) historicalScoresView.style.display = 'none';
        // Note: chatWindow is usually always visible, but its content might be cleared.
    }

    // --- Helper function to hide all floating panels ---
    function hideAllFloatingPanels() {
        if (settingsPanel) settingsPanel.classList.remove('active');
        if (companySearchPanel) companySearchPanel.classList.remove('active');
    }

    // --- Sidebar Item Click Handlers ---
    if (previousScoresSidebarItem) {
        previousScoresSidebarItem.addEventListener('click', () => {
            allSidebarItems.forEach(item => item.classList.remove('active'));
            previousScoresSidebarItem.classList.add('active');
            quizActive = false; // Deactivate quiz when viewing scores
            displayPreviousScores();
        });
    }

    // Function to activate Aptitude mode
    function activateAptitudeMode() {
        allSidebarItems.forEach(item => item.classList.remove('active'));
        aptitudeSidebarItem.classList.add('active');
        
        hideAllContentAreas(); // Hide other content areas
        hideAllFloatingPanels(); // Hide floating panels

        if (chatWindow) chatWindow.innerHTML = ''; // Clear chat window for new quiz
        addChatBubble('Starting a new quiz session! Let\'s test your knowledge.', 'ai');
        
        if (historicalScoresView) historicalScoresView.style.display = 'none';
        if (liveStatsView) liveStatsView.style.display = 'block'; // Show live stats for quiz
        if (statsPanelHeader) statsPanelHeader.textContent = 'SCORE STATISTICS';
        
        if (quizInputArea) quizInputArea.style.display = 'block'; // Show quiz input area
        if (quizProgressArea) quizProgressArea.style.display = 'block'; // Show progress bar

        resetQuizState(); // Reset quiz variables
        askRandomQuestion(); // Ask the first question
    }

    if (aptitudeSidebarItem) {
        aptitudeSidebarItem.addEventListener('click', activateAptitudeMode);
    }

    // Function to activate AI Chat mode
    function activateAIChatMode() {
        allSidebarItems.forEach(item => item.classList.remove('active'));
        aiChatSidebarItem.classList.add('active');

        hideAllContentAreas(); // Hide other content areas (including quiz input/progress)
        hideAllFloatingPanels(); // Hide floating panels

        if (chatWindow) chatWindow.innerHTML = ''; // Clear chat history for new AI chat session
        addChatBubble("Hello! I'm your AI assistant. Ask me anything!", 'ai');
        
        if (aiChatInputArea) aiChatInputArea.style.display = 'flex'; // Show AI chat input area (use flex for styling)
        if (geminiChatInput) geminiChatInput.focus(); // Focus on the input field
        quizActive = false; // Deactivate quiz mode
    }

    // NEW: Event Listener for the AI Chat sidebar item
    if (aiChatSidebarItem) {
        aiChatSidebarItem.addEventListener('click', activateAIChatMode);
    }

    // --- Company Search Logic ---
    if (companySearchButton && companySearchPanel) {
        companySearchButton.addEventListener('click', () => {
            console.log('Company Search button clicked. Toggling panel.');
            hideAllFloatingPanels(); // Hide other floating panels
            companySearchPanel.classList.add('active'); // Show company search panel
            
            // No sidebar item to activate visually for company search button in your current HTML
            
            if (companyDetailsOutput) companyDetailsOutput.innerHTML = '<p class="placeholder-text">Enter a company name and click \'Search\' to view details.</p>';
            if (companyNameInput) companyNameInput.value = '';
            quizActive = false; // Deactivate quiz mode
            console.log('Current companies array:', companies);
        });
    }

    if (closeCompanySearchButton && companySearchPanel) {
        closeCompanySearchButton.addEventListener('click', () => {
            console.log('Close Company Search button clicked.');
            companySearchPanel.classList.remove('active');
        });
    }

    function searchCompany() {
        if (!companyNameInput || !companyDetailsOutput) {
            console.error('Company search elements not found.');
            return;
        }

        const searchTerm = companyNameInput.value.trim().toLowerCase();
        companyDetailsOutput.innerHTML = '';

        console.log(`Searching for: "${searchTerm}"`);
        console.log('Companies available for search:', companies);

        if (searchTerm === '') {
            companyDetailsOutput.innerHTML = '<p class="placeholder-text">Please enter a company name.</p>';
            return;
        }

        const foundCompany = companies.find(company =>
            (company.name && company.name.toLowerCase().includes(searchTerm)) ||
            (company.abbreviation && company.abbreviation.toLowerCase() === searchTerm)
        );

        if (foundCompany) {
            console.log('Company found:', foundCompany);
            companyDetailsOutput.innerHTML = `
                <strong>${foundCompany.name} ${foundCompany.abbreviation ? `(${foundCompany.abbreviation})` : ''}</strong>
                <p>Industry: ${foundCompany.industry || 'N/A'}</p>
                <p>Location: ${foundCompany.location || 'N/A'}</p>
                <p>Founded: ${foundCompany.founded || 'N/A'}</p>
                <p>Open Roles: ${foundCompany.openRoles !== undefined ? foundCompany.openRoles : 'N/A'}</p>
                ${foundCompany.careersLink ? `<a href="${foundCompany.careersLink}" target="_blank">View Careers</a>` : ''}
            `;
        } else {
            console.log('Company not found for search term:', searchTerm);
            companyDetailsOutput.innerHTML = '<p class="placeholder-text">Company not found. Try another name.</p>';
        }
    }

    if (searchCompanyButton) searchCompanyButton.addEventListener('click', searchCompany);
    if (companyNameInput) {
        companyNameInput.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                searchCompany();
            }
        });
    }

    // --- Global Click Listener for closing floating panels ---
    document.addEventListener('click', (event) => {
        // Close company search panel if click outside
        if (companySearchPanel && companySearchPanel.classList.contains('active') &&
            !companySearchPanel.contains(event.target) &&
            (!companySearchButton || !companySearchButton.contains(event.target))) {
            companySearchPanel.classList.remove('active');
            console.log('Closed company search panel by outside click.');
        }

        // Close settings panel if click outside
        if (settingsPanel && settingsPanel.classList.contains('active') &&
            !settingsPanel.contains(event.target) &&
            (!settingsButton || !settingsButton.contains(event.target))) {
            settingsPanel.classList.remove('active');
            console.log('Closed settings panel by outside click.');
        }
    });

    // --- Initial setup on page load ---
    loadQuestions();
    loadCompanies();
    
    // Set initial view to Aptitude
    activateAptitudeMode();
});