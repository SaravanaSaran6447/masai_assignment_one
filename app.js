document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('recipeForm');
    const resultContainer = document.getElementById('resultContainer');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const recipeOutput = document.getElementById('recipeOutput');
    const submitButton = document.querySelector('.magic-button');
    const buttonText = document.querySelector('.button-text');
    const sparkles = document.querySelector('.sparkles');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // 1. Get input values
        const apiKey = document.getElementById('apiKey').value.trim();
        const ing1 = document.getElementById('ingredient1').value.trim();
        const ing2 = document.getElementById('ingredient2').value.trim();
        const ing3 = document.getElementById('ingredient3').value.trim();

        // Validation
        if (!apiKey) {
            showError("Please enter your Gemini API Key.");
            return;
        }
        if (!ing1 || !ing2 || !ing3) {
            showError("Please enter all three ingredients.");
            return;
        }

        // 2. Prepare UI for loading
        setLoadingState(true);

        // 3. Construct prompt
        const promptText = `I have these three ingredients: ${ing1}, ${ing2}, and ${ing3}. Please give me a simple, delicious recipe I can make with them. Include a catchy title, a short description, an estimated time, a list of any other basic pantry staples I might need (like salt, oil, etc.), and step-by-step instructions.`;

        // 4. Call Gemini API
        try {
            const recipeMarkdown = await fetchGeminiRecipe(apiKey, promptText);
            
            // 5. Display Result
            displayRecipe(recipeMarkdown);
        } catch (error) {
            console.error("API Error:", error);
            showError(`Failed to fetch recipe: ${error.message}`);
        } finally {
            setLoadingState(false);
        }
    });

    async function fetchGeminiRecipe(apiKey, prompt) {
        // Using Gemini 1.5 Flash for fast text generation
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
        
        const payload = {
            contents: [{
                parts: [{
                    text: prompt
                }]
            }],
            generationConfig: {
                temperature: 0.7, // Slight creativity
            }
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || "Unknown API error occurred");
        }

        const data = await response.json();
        
        // Extract the text from the Gemini response structure
        if (data.candidates && data.candidates.length > 0 && data.candidates[0].content && data.candidates[0].content.parts.length > 0) {
            return data.candidates[0].content.parts[0].text;
        } else {
            throw new Error("Unexpected response structure from API");
        }
    }

    function displayRecipe(markdownText) {
        // Clear previous errors
        clearError();
        
        // Ensure container is visible
        resultContainer.classList.remove('hidden');
        
        // Use the 'marked' library (included via CDN in index.html) to parse Markdown to HTML
        if (typeof marked !== 'undefined') {
            recipeOutput.innerHTML = marked.parse(markdownText);
        } else {
            // Fallback if marked fails to load: just show raw text with line breaks
            recipeOutput.innerHTML = `<pre style="white-space: pre-wrap; font-family: inherit;">${markdownText}</pre>`;
        }
    }

    function setLoadingState(isLoading) {
        if (isLoading) {
            submitButton.disabled = true;
            buttonText.textContent = "Cooking...";
            sparkles.classList.add('hidden');
            
            resultContainer.classList.remove('hidden');
            recipeOutput.innerHTML = ''; // clear old output
            loadingIndicator.classList.remove('hidden');
            clearError();
        } else {
            submitButton.disabled = false;
            buttonText.textContent = "Cook Magic";
            sparkles.classList.remove('hidden');
            
            loadingIndicator.classList.add('hidden');
        }
    }

    function showError(message) {
        // Remove existing error if any
        clearError();

        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.id = 'currentError';
        errorDiv.textContent = message;

        // Insert before the form
        const formCard = document.querySelector('.input-card');
        formCard.insertBefore(errorDiv, formCard.firstChild);
    }

    function clearError() {
        const existingError = document.getElementById('currentError');
        if (existingError) {
            existingError.remove();
        }
    }
});