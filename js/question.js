/**
 * QUESTION CLASS - renders and handles one question
 * (click + keyboard 1-4, 15s setInterval timer, sound effects)
 */
import SoundManager from "./sounds.js";

const TIME_PER_QUESTION = 15; // seconds
const WARNING_AT = 5; // seconds
const NEXT_DELAY = 1500; // ms to show result before leaving
const EXIT_DURATION = 400; // ms exit animation

// one shared instance so the AudioContext is reused
const sounds = new SoundManager();

export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;
    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;
    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((a) =>
      this.decodeHtml(a)
    );
    this.allAnswers = this.shuffleAnswers();
    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = TIME_PER_QUESTION;
    this.keyHandler = null;
    this.timeouts = [];
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    const arr = [...this.wrongAnswers, this.correctAnswer];
    // True/False keeps a fixed order: True first, False second
    if (this.questionData.type === "boolean") {
      return arr.sort((a) => (a === "True" ? -1 : 1));
    }
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.total) * 100);
  }

  escapeAttr(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  displayQuestion() {
    const total = this.quiz.total;
    const difficulty = this.questionData.difficulty;
    const diffIcon = { easy: "face-smile", medium: "face-meh", hard: "skull" }[difficulty] || "face-smile";
    const maxKey = this.allAnswers.length;

    const answersHtml = this.allAnswers
      .map(
        (answer, i) => `
        <button class="answer-btn" data-answer="${this.escapeAttr(answer)}">
          <span class="answer-key">${i + 1}</span>
          <span class="answer-text">${this.escapeAttr(answer)}</span>
        </button>`
      )
      .join("");

    this.container.innerHTML = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${total}</span>
          </div>
          <div class="xp-bar"><div class="xp-bar-fill" style="width: ${this.getProgress()}%"></div></div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i><span>${this.escapeAttr(this.category)}</span>
          </div>
          <div class="stat-badge difficulty ${difficulty}">
            <i class="fa-solid fa-${diffIcon}"></i><span>${difficulty}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i><span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i><span>${this.index + 1}/${total}</span>
          </div>
        </div>

        <h2 class="question-text">${this.escapeAttr(this.question)}</h2>
        <div class="answers-grid">${answersHtml}</div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${maxKey} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${this.quiz.score}</div>
          </div>
        </div>
      </div>`;

    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    this.container.querySelectorAll(".answer-btn").forEach((btn) => {
      btn.addEventListener("click", () => this.checkAnswer(btn));
    });

    const validKeys = this.allAnswers.map((_, i) => String(i + 1));
    this.keyHandler = (e) => {
      if (!validKeys.includes(e.key)) return;
      const btn = this.container.querySelectorAll(".answer-btn")[Number(e.key) - 1];
      if (btn) this.checkAnswer(btn);
    };
    document.addEventListener("keydown", this.keyHandler);
  }

  removeEventListeners() {
    if (this.keyHandler) {
      document.removeEventListener("keydown", this.keyHandler);
      this.keyHandler = null;
    }
  }

  startTimer() {
    const timerBadge = this.container.querySelector(".stat-badge.timer");
    const timerValue = this.container.querySelector(".timer-value");

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;
      timerValue.textContent = this.timeRemaining;

      if (this.timeRemaining <= WARNING_AT) {
        timerBadge.classList.add("warning");
        if (this.timeRemaining > 0) sounds.playTick();
      }
      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
    this.timerInterval = null;
  }

  handleTimeUp() {
    if (this.answered) return;
    this.answered = true;
    this.removeEventListeners();
    sounds.playTimeUp();
    this.highlightCorrectAnswer();
    this.container.querySelectorAll(".answer-btn").forEach((b) => {
      if (!b.classList.contains("correct-reveal")) b.classList.add("disabled");
    });

    const card = this.container.querySelector(".question-card");
    const msg = document.createElement("div");
    msg.className = "time-up-message";
    msg.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
    card.querySelector(".answers-grid").after(msg);

    this.animateQuestion(EXIT_DURATION);
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selected = choiceElement.dataset.answer;
    const isCorrect = selected.toLowerCase() === this.correctAnswer.toLowerCase();

    if (isCorrect) {
      choiceElement.classList.add("correct");
      this.quiz.incrementScore();
      sounds.playCorrect();
      const scoreEl = this.container.querySelector(".score-item-value");
      if (scoreEl) scoreEl.textContent = this.quiz.score;
    } else {
      choiceElement.classList.add("wrong");
      sounds.playWrong();
      this.highlightCorrectAnswer();
    }

    this.container.querySelectorAll(".answer-btn").forEach((b) => {
      if (b !== choiceElement && !b.classList.contains("correct-reveal")) {
        b.classList.add("disabled");
      }
    });

    this.animateQuestion(EXIT_DURATION);
  }

  highlightCorrectAnswer() {
    this.container.querySelectorAll(".answer-btn").forEach((b) => {
      if (b.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        b.classList.add("correct-reveal");
      }
    });
  }

  getNextQuestion() {
    if (this.quiz.nextQuestion()) {
      const next = new Question(this.quiz, this.container, this.onQuizEnd);
      next.displayQuestion();
    } else {
      sounds.playFinish();
      this.container.innerHTML = this.quiz.endQuiz();
      const playAgain = this.container.querySelector(".btn-restart");
      if (playAgain) playAgain.addEventListener("click", () => this.onQuizEnd());
    }
  }

  animateQuestion(duration) {
    const t1 = setTimeout(() => {
      const card = this.container.querySelector(".question-card");
      if (card) card.classList.add("exit");
      const t2 = setTimeout(() => this.getNextQuestion(), duration);
      this.timeouts.push(t2);
    }, NEXT_DELAY);
    this.timeouts.push(t1);
  }
}
