import React from "react";

// Loaded assessment-এর প্রশ্নগুলো mark table-এর আগে দেখায়।
export default function AssessmentQuestionList({ questions }) {
  return (
    <section className="assessment-questions">
      <h3>Questions ({questions.length})</h3>
      {questions.map((question, index) => (
        <p key={question.id || index}>
          <strong>Q{index + 1}:</strong> {question.question}
        </p>
      ))}
    </section>
  );
}
