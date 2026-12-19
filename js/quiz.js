/**
 * QUIZ CLASS - manages the whole game state
 */
const API_BASE = "https://opentdb.com/api.php";
const STORAGE_KEY = "quizHighScores";

export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  buildApiUrl() {
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      difficulty: this.difficulty,
    });
    if (this.category) params.set("category", this.category);
    return `${API_BASE}?${params.toString()}`;
  }

  async getQuestions() {
    const response = await fetch(this.buildApiUrl());
    if (response.status === 429) {
      throw new Error("Too many requests. Please wait a few seconds and try again.");
    }
    if (!response.ok) {
      throw new Error(`Request failed (status ${response.status}).`);
    }
    const data = await response.json();
    if (data.response_code === 0) {
      this.questions = data.results;
      return this.questions;
    }
    if (data.response_code === 1) {
      throw new Error("Not enough questions for these options. Try fewer questions or another category.");
    }
    if (data.response_code === 5) {
      throw new Error("Too many requests. Please wait a few seconds and try again.");
    }
    throw new Error("Could not load questions. Please try again.");
  }

  incrementScore() {
    this.score++;
  }

  getCurrentQuestion() {
    return this.questions[this.currentQuestionIndex] || null;
  }

  nextQuestion() {
    this.currentQuestionIndex++;
    return this.currentQuestionIndex < this.questions.length;
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  // use the real number of questions received (API may return fewer)
  get total() {
    return this.questions.length || this.numberOfQuestions;
  }

  getScorePercentage() {
    return Math.round((this.score / this.total) * 100);
  }

  getHighScores() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  saveHighScore() {
    const scores = this.getHighScores();
    scores.push({
      name: this.playerName,
      score: this.score,
      total: this.total,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toISOString(),
    });
    scores.sort((a, b) => b.percentage - a.percentage);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scores.slice(0, 10)));
    } catch {
      /* storage unavailable - ignore */
    }
  }

  isHighScore() {
    const scores = this.getHighScores();
    if (scores.length < 10) return true;
    return this.getScorePercentage() > scores[scores.length - 1].percentage;
  }

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();
    const isNewRecord = this.isHighScore();
    if (isNewRecord) this.saveHighScore(); // save BEFORE reading the list
    const scores = this.getHighScores();
    const medals = ["gold", "silver", "bronze"];

    const items = scores
      .map(
        (s, i) => `
          <li class="leaderboard-item ${medals[i] || ""}">
            <span class="leaderboard-rank">#${i + 1}</span>
            <span class="leaderboard-name">${this.escapeHtml(String(s.name))}</span>
            <span class="leaderboard-score">${Number(s.percentage)}%</span>
          </li>`
      )
      .join("");

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.total}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>
        ${
          isNewRecord
            ? `<div class="new-record-badge"><i class="fa-solid fa-star"></i> New High Score!</div>`
            : ""
        }
        <div class="leaderboard">
          <h4 class="leaderboard-title"><i class="fa-solid fa-trophy"></i> Leaderboard</h4>
          <ul class="leaderboard-list">${items}</ul>
        </div>
        <div class="action-buttons">
          <button class="btn-restart"><i class="fa-solid fa-rotate-right"></i> Play Again</button>
        </div>
      </div>`;
  }
}
