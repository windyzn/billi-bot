import React from 'react';

interface StepProgressProps {
  currentStep: number;
  onStepClick: (step: number) => void;
}

const StepProgress: React.FC<StepProgressProps> = ({ currentStep, onStepClick }) => {
  const steps = ["Friends", "Items", "Split", "Payments", "Results"];

  return (
    <nav className="flex items-center justify-between mb-8 overflow-x-auto no-scrollbar" aria-label="Steps">
      {steps.map((label, index) => {
        const stepNumber = index + 1;
        const isActive = currentStep === stepNumber;
        const isCompleted = currentStep > stepNumber;

        return (
          <React.Fragment key={label}>
            <button
              onClick={() => onStepClick(stepNumber)}
              className="flex flex-col items-center min-w-[56px] group rounded-lg"
              aria-current={isActive ? 'step' : undefined}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all group-active:scale-90 ${
                isActive ? 'bg-accent text-on-accent' :
                isCompleted ? 'bg-miel text-espresso' : 'bg-surface text-ink/70'
              }`}>
                {isCompleted ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
                ) : stepNumber}
              </div>
              <span className={`text-xs mt-1.5 transition-colors ${isActive ? 'text-accent font-medium' : 'text-ink/70'}`}>
                {label}
              </span>
            </button>
            {index < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mx-1 mb-5 rounded-full transition-colors ${isCompleted ? 'bg-miel' : 'bg-surface'}`} />
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};

export default StepProgress;
