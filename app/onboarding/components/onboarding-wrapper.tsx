'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export default function OnboardingFormWrapper(props: any) {
  const [step, setStep] = useState(1);

  return (
    <div className="w-full">
      <div className="bg-muted mb-6 h-1 w-full overflow-hidden rounded-full">
        <div
          className="bg-primary h-1 rounded-full transition-all duration-300"
          style={{ width: `${(step / 3) * 100}%` }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {/* Step slots reserved for optional wrapper usage */}
        </motion.div>
      </AnimatePresence>

      <div className="border-border mt-6 flex justify-between gap-2 border-t pt-5">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="border-border bg-background text-foreground hover:bg-muted rounded-md border px-4 py-2 text-sm"
          >
            Back
          </button>
        )}
        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="bg-primary text-primary-foreground hover:bg-primary/90 ml-auto rounded-md px-4 py-2 text-sm"
          >
            Next
          </button>
        ) : (
          <button
            type="submit"
            className="bg-primary text-primary-foreground hover:bg-primary/90 ml-auto rounded-md px-4 py-2 text-sm"
          >
            Complete Profile
          </button>
        )}
      </div>
    </div>
  );
}
