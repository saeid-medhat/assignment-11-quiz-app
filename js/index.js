/**
 * MAIN ENTRY POINT
 */
import Quiz from "./quiz.js";
import Question from "./question.js";

// ---------- DOM ----------
const quizOptionsForm = document.getElementById("quizOptions");
const playerNameInput = document.getElementById("playerName");
const categoryInput = document.getElementById("categoryMenu");
const difficultyOptions = document.getElementById("difficultyOptions");
const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");
const questionsContainer = document.querySelector(".questions-container");

let currentQuiz = null;
let isStarting = false; // prevents double-start while loading

// ---------- Loading / Error ----------
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>`;
}

function hideLoading() {
  const overlay = questionsContainer.querySelector(".loading-overlay");
  if (overlay) overlay.remove();
}

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message"></p>
      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>`;
  questionsContainer.querySelector(".error-message").textContent = message;
  questionsContainer
    .querySelector(".retry-btn")
    .addEventListener("click", resetToStart);
}

// ---------- Form ----------
function validateForm() {
  const raw = questionsNumber.value.trim();
  if (raw === "") {
    return { isValid: false, error: "Please enter the number of questions." };
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    return { isValid: false, error: "Minimum is 1 question." };
  }
  if (value > 50) {
    return { isValid: false, error: "Maximum is 50 questions." };
  }
  return { isValid: true, error: null };
}

function showFormError(message) {
  const old = quizOptionsForm.querySelector(".form-error");
  if (old) old.remove();

  const div = document.createElement("div");
  div.className = "form-error";
  div.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> `;
  div.append(message);
  startQuizBtn.before(div);

  setTimeout(() => {
    div.style.transition = "opacity 0.4s";
    div.style.opacity = "0";
    setTimeout(() => div.remove(), 400);
  }, 3000);
}

function resetToStart() {
  questionsContainer.innerHTML = "";
  playerNameInput.value = "";
  questionsNumber.value = 10;
  quizOptionsForm.classList.remove("hidden");
  currentQuiz = null;
}

// ---------- Start ----------
async function startQuiz() {
  if (isStarting) return;

  const { isValid, error } = validateForm();
  if (!isValid) {
    showFormError(error);
    return;
  }

  const playerName = playerNameInput.value.trim() || "Player";
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value;
  const numberOfQuestions = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);
  quizOptionsForm.classList.add("hidden");
  showLoading();
  isStarting = true;

  try {
    await currentQuiz.getQuestions();
    hideLoading();
    if (!currentQuiz.questions.length) {
      throw new Error("No questions were returned. Please try again.");
    }
    new Question(currentQuiz, questionsContainer, resetToStart).displayQuestion();
  } catch (err) {
    hideLoading();
    showError(err.message || "Failed to load questions. Please try again.");
  } finally {
    isStarting = false;
  }
}

// ---------- Events ----------
startQuizBtn.addEventListener("click", startQuiz);
questionsNumber.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    startQuiz();
  }
});
