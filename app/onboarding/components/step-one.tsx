import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  useFormField,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { CustomUpload } from '@/components/profile/custom-upload';
import {
  OnboardingFormInput,
  OnboardingFormValues,
} from '@/app/onboarding/components/onboarding-form';
import { UseFormReturn } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import AvailabilityBadge from '@/components/auth/availability-badge';

interface StepOneProps {
  form: UseFormReturn<OnboardingFormInput, unknown, OnboardingFormValues>;
  isUsernameAvailable: 'true' | 'false' | 'loading' | 'null';
  onNext: () => void;
  onUsernameChange: (value: string) => void;
}

function UsernameFieldHint() {
  const { error } = useFormField();
  if (error) {
    return <FormMessage className="text-xs font-medium" />;
  }
  return (
    <FormDescription className="text-xs">
      At least 3 characters · letters and numbers only · max 20
    </FormDescription>
  );
}

export function StepOne({
  form,
  onNext,
  isUsernameAvailable,
  onUsernameChange,
}: StepOneProps) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="eyebrow text-muted-foreground">Step 1 of 3</p>
        <h2 className="font-display text-heading text-foreground mt-1 italic">
          Profile essentials
        </h2>
      </div>

      <div className="space-y-4">
        <FormField
          control={form.control}
          name="picture"
          render={({ field }) => (
            <FormItem className="gap-0">
              <FormControl>
                <CustomUpload
                  currentImageUrl={field.value}
                  altText={field.value ?? ''}
                  onUploadComplete={(url) => field.onChange(url)}
                  size="md"
                />
              </FormControl>
              <FormLabel className="text-muted-foreground mt-2 text-center text-xs">
                Click or drag & drop to upload a profile photo
              </FormLabel>
              <FormMessage />
            </FormItem>
          )}
        />

        <div>
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem className="gap-2">
                <div className="flex w-full items-center gap-2">
                  <FormLabel htmlFor="username">Username</FormLabel>
                  <AvailabilityBadge availability={isUsernameAvailable} />
                </div>
                <FormControl>
                  <Input
                    id="username"
                    placeholder="justakidfromakron"
                    {...field}
                    onChange={(e) => {
                      field.onChange(e);
                      onUsernameChange(e.target.value);
                    }}
                  />
                </FormControl>
                {/* Fixed hint/error line so the Next row does not jump. */}
                <div className="min-h-5">
                  <UsernameFieldHint />
                </div>
              </FormItem>
            )}
          />

          <div className="border-border flex justify-end border-t pt-4">
            <Button
              type="button"
              onClick={onNext}
              className="w-full sm:w-auto sm:min-w-32"
              disabled={
                isUsernameAvailable !== 'true' ||
                !!form.formState.errors.username
              }
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
