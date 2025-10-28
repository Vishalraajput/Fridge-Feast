// --- DOM Element Selection ---
const ingredientInput = document.getElementById('ingredient-input');
const addIngredientBtn = document.getElementById('add-ingredient-btn');
const ingredientsList = document.getElementById('ingredients-list');
const findRecipeBtn = document.getElementById('find-recipe-btn');
const resetBtn = document.getElementById('reset-btn');
const loader = document.getElementById('loader');
const recipeOutput = document.getElementById('recipe-output');
const recipeContainer = document.getElementById('recipe-container');

// --- State Management ---
let ingredients = [];

// --- Event Listeners ---
addIngredientBtn.addEventListener('click', addIngredient);
ingredientInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault(); // Prevent form submission if it's in a form
        addIngredient();
    }
});

// Use event delegation for removing ingredients. It's more efficient.
ingredientsList.addEventListener('click', (e) => {
    if (e.target.classList.contains('remove-btn')) {
        removeIngredient(e);
    }
});

findRecipeBtn.addEventListener('click', getRecipe);
resetBtn.addEventListener('click', resetAll);

// --- Functions ---

/**
 * Adds an ingredient from the input field to our 'ingredients' array.
 */
function addIngredient() {
    const ingredientText = ingredientInput.value.trim().toLowerCase();
    // Only add if it's not empty and not already included.
    if (ingredientText && !ingredients.includes(ingredientText)) {
        ingredients.push(ingredientText);
        renderIngredients();
        ingredientInput.value = '';
        ingredientInput.focus();
    }
}

/**
 * Updates the webpage to show the current list of ingredients as tags.
 */
function renderIngredients() {
    ingredientsList.innerHTML = ''; // Clear the current list
    ingredients.forEach((ingredient) => {
        const tag = document.createElement('div');
        tag.className = 'bg-amber-100 text-amber-800 text-sm font-medium px-3 py-1.5 rounded-full flex items-center gap-2 cursor-pointer transition-transform duration-200 hover:scale-105';

        const displayName = ingredient.charAt(0).toUpperCase() + ingredient.slice(1);
        tag.innerHTML = `
            <span>${displayName}</span>
            <button data-ingredient="${ingredient}" class="remove-btn font-bold text-amber-600 hover:text-amber-900 leading-none text-xl">&times;</button>
        `;
        ingredientsList.appendChild(tag);
    });
    updateFindRecipeButtonState();
}

/**
 * Removes a specific ingredient from the list.
 * @param {Event} e The click event from the remove button.
 */
function removeIngredient(e) {
    const ingredientToRemove = e.target.dataset.ingredient;
    ingredients = ingredients.filter(ing => ing !== ingredientToRemove);
    renderIngredients();
}

/**
 * Enables or disables the "Find Recipe" button.
 */
function updateFindRecipeButtonState() {
    findRecipeBtn.disabled = ingredients.length === 0;
}

/**
 * Resets the entire interface.
 */
function resetAll() {
    ingredients = [];
    renderIngredients();
    recipeOutput.innerHTML = '';
    recipeOutput.classList.add('hidden');
    ingredientInput.value = '';
    ingredientInput.focus();
}
async function getRecipe() {
    if (ingredients.length === 0) {
        displayError("Please add some ingredients first!");
        return;
    }

    loader.classList.remove('hidden');
    recipeOutput.classList.add('hidden');
    recipeOutput.innerHTML = '';
    findRecipeBtn.disabled = true;


    const apiKey = Keyid; // Ensure your API key is correctly set here
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`;

    const prompt = `Generate a simple recipe using only the following ingredients: ${ingredients.join(', ')}. Also consider common pantry staples like salt, pepper, oil, and water. Please format the response as a valid JSON object with these exact keys: "recipeName" (string), "description" (a short, enticing string), "ingredients" (an array of strings), "instructions" (an array of strings). Do not include any text or markdown formatting like \`\`\`json before or after the JSON object. Just provide the raw JSON.`;

    const payload = {
        contents: [{
            parts: [{
                text: prompt
            }]
        }]
    };

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            // This will now provide a more specific error based on the actual response
            const errorData = await response.json();
            throw new Error(`API request failed with status ${response.status}: ${errorData.error.message}`);
        }

        const result = await response.json();
        
        const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
            throw new Error("Received an empty response from the API.");
        }
        
        const jsonMatch = rawText.match(/{[\s\S]*}/);
        if (!jsonMatch) {
            throw new Error("Could not find valid JSON in the API response.");
        }
        
        const recipeJson = JSON.parse(jsonMatch[0]);

        displayRecipe(recipeJson);

    } catch (error) {
        console.error('Error fetching recipe:', error);
        displayError('Sorry, I couldn’t cook up a recipe right now. Please check the console for details and try again.');
    } finally {
        loader.classList.add('hidden');
        findRecipeBtn.disabled = false;
    }
}

/**
 * Displays the formatted recipe on the page.
 * @param {object} recipe The parsed recipe object.
 */
function displayRecipe(recipe) {
    const ingredientsHtml = recipe.ingredients.map(ing => `<li>${ing}</li>`).join('');
    const instructionsHtml = recipe.instructions.map(step => `<li>${step}</li>`).join('');

    recipeOutput.innerHTML = `
        <h2 class="text-2xl md:text-3xl font-bold text-gray-800 mb-2">${recipe.recipeName}</h2>
        <p class="text-gray-600 mb-6">${recipe.description}</p>
        
        <h3 class="text-xl font-semibold text-gray-700 mb-2 border-b pb-2">Ingredients</h3>
        <ul class="list-disc pl-6 mb-6 space-y-1">${ingredientsHtml}</ul>
        
        <h3 class="text-xl font-semibold text-gray-700 mb-2 border-b pb-2">Instructions</h3>
        <ol class="list-decimal pl-6 space-y-2">${instructionsHtml}</ol>
    `;
    recipeOutput.classList.remove('hidden');
}

/**
 * Displays an error message in the recipe output area.
 * @param {string} message The error message to display.
 */
function displayError(message) {
    recipeOutput.innerHTML = `<div class="text-center text-red-600 bg-red-50 p-4 rounded-lg">${message}</div>`;
    recipeOutput.classList.remove('hidden');
}

// --- Initial Setup ---
updateFindRecipeButtonState();