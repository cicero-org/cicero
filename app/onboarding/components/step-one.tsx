import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { CustomUpload } from '@/components/profile/custom-upload';
import {
  OnboardingFormInput,
  OnboardingFormValues,
} from '@/app/onboarding/components/onboarding-form';
import { UseFormReturn } from 'react-hook-form';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import AvailabilityBadge from '@/components/auth/availability-badge';

interface StepOneProps {
  form: UseFormReturn<OnboardingFormInput, unknown, OnboardingFormValues>;
  isUsernameAvailable: 'true' | 'false' | 'loading' | 'null';
  onNext: () => void;
  onUsernameChange: (value: string) => void;
}

export function StepOne({
  form,
  onNext,
  isUsernameAvailable,
  onUsernameChange,
}: StepOneProps) {
  return (
    <>
      <Card className="gap-0 p-6">
        <h2 className="font-display mb-1 text-xl md:text-2xl">
          Profile Essentials
        </h2>
        <div className="space-y-5">
          <FormField
            control={form.control}
            name="picture"
            render={({ field }) => (
              <FormItem className="mb-2 gap-0">
                <FormControl>
                  <CustomUpload
                    currentImageUrl={field.value}
                    altText={field.value ?? ''}
                    onUploadComplete={(url) => field.onChange(url)}
                  />
                </FormControl>
                <FormLabel className="text-muted-foreground mt-2 text-center text-xs">
                  Click or drag & drop to upload a profile photo
                </FormLabel>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem className="mb-3">
                <div className="flex w-full items-center gap-1">
                  <FormLabel htmlFor="username" className="my-1">
                    Username
                  </FormLabel>
                  <AvailabilityBadge availability={isUsernameAvailable} />
                </div>
                {/* <FormMessage className="ml-1 self-end text-right" /> */}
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
              </FormItem>
            )}
          />

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={onNext}
              className="w-full p-6 text-base"
              disabled={
                isUsernameAvailable !== 'true' ||
                !!form.formState.errors.username
              }
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </>
  );
}
