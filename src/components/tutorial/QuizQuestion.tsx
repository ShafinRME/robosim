"use client";

interface QuizOption {
  value: string | number;
  label: string;
}

interface QuizQuestionProps {
  questionId: string;
  questionText: string;
  options: QuizOption[];
  selectedValue: string | number | undefined;
  onSelect: (questionId: string, value: string | number) => void;
  // Only shown after submission — undefined before, then true/false per
  // question so the user can see exactly what they got right/wrong.
  isCorrect?: boolean;
  disabled?: boolean;
}

export default function QuizQuestion({
  questionId,
  questionText,
  options,
  selectedValue,
  onSelect,
  isCorrect,
  disabled = false,
}: QuizQuestionProps) {
  const showResult = isCorrect !== undefined;

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.02)",
        border: `1px solid ${
          showResult
            ? isCorrect
              ? "rgba(29,158,117,0.3)"
              : "rgba(239,68,68,0.3)"
            : "rgba(127,119,221,0.2)"
        }`,
        borderRadius: 14,
        padding: "20px",
        marginBottom: 14,
      }}
    >
      <p
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: "#fff",
          marginBottom: 14,
        }}
      >
        {questionText}
        {showResult && (
          <span
            style={{
              marginLeft: 8,
              fontSize: 12,
              color: isCorrect ? "#1D9E75" : "#EF4444",
            }}
          >
            {isCorrect ? "✓ Correct" : "✗ Incorrect"}
          </span>
        )}
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {options.map((opt) => {
          const isSelected = selectedValue === opt.value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(questionId, opt.value)}
              style={{
                textAlign: "left",
                padding: "10px 14px",
                borderRadius: 9,
                border: `1px solid ${
                  isSelected
                    ? "rgba(127,119,221,0.5)"
                    : "rgba(255,255,255,0.08)"
                }`,
                background: isSelected
                  ? "rgba(127,119,221,0.12)"
                  : "rgba(255,255,255,0.015)",
                color: isSelected ? "#fff" : "rgba(255,255,255,0.6)",
                fontSize: 13,
                cursor: disabled ? "not-allowed" : "pointer",
                opacity: disabled && !isSelected ? 0.5 : 1,
                transition: "all 0.15s ease",
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
