import {
  OnboardingFormInput,
  OnboardingFormValues,
} from '@/app/onboarding/components/onboarding-form';
import { Button } from '@/components/ui/button';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Toggle } from '@/components/ui/toggle';
import { UseFormReturn } from 'react-hook-form';

interface StepTwoProps {
  form: UseFormReturn<OnboardingFormInput, unknown, OnboardingFormValues>;
  onNext: () => void;
  onBack: () => void;
}

const socialPlatforms = ['X (Twitter)', 'Threads', 'BlueSky'] as const;

export function StepTwo({ form, onNext, onBack }: StepTwoProps) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="eyebrow text-muted-foreground">Step 2 of 3</p>
        <h2 className="font-display text-heading text-foreground mt-1 italic">
          Personal details
        </h2>
      </div>

      <div className="space-y-4">
        <FormField
          control={form.control}
          name="age"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Age</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  placeholder="e.g., 25"
                  {...field}
                  value={
                    field.value == null || field.value === ''
                      ? ''
                      : String(field.value)
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="social_platform"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Social platform (optional)</FormLabel>
              <FormControl>
                <div className="flex flex-wrap gap-2">
                  {socialPlatforms.map((platform) => (
                    <Toggle
                      key={platform}
                      pressed={field.value === platform}
                      onPressedChange={(pressed) => {
                        field.onChange(pressed ? platform : null);
                        if (!pressed) {
                          form.setValue('social_handle', '');
                        }
                      }}
                      variant="outline"
                      className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                    >
                      {platform}
                    </Toggle>
                  ))}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="social_handle"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Social handle</FormLabel>
              <FormControl>
                <Input
                  placeholder={
                    form.watch('social_platform')
                      ? 'Enter handle (without @)'
                      : 'Select a platform first'
                  }
                  {...field}
                  value={field.value ?? ''}
                  disabled={!form.watch('social_platform')}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="border-border flex gap-2 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={onBack}
          >
            Back
          </Button>
          <Button type="button" onClick={onNext} className="flex-1">
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
