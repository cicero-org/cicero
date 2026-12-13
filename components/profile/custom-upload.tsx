'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from '@uploadthing/react';
import { generateClientDropzoneAccept } from 'uploadthing/client';
import { useUploadThing } from '@/server/utils/uploadthing';
import { Upload } from 'lucide-react';
import RotateLoader from 'react-spinners/RotateLoader';

import { revalidateUserProfile } from '@/app/(main)/actions/actions';
import { User } from '@/lib/definitions';
import Image from 'next/image';
import React from 'react';

interface CustomUploadProps {
  currentImageUrl: string | null | undefined;
  altText: string;
  onUploadComplete: (url: string) => void;
  /** `sm` fits edit dialogs; `md` for onboarding; default keeps the large cropper. */
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASS = {
  sm: 'size-24',
  md: 'size-32 md:size-36',
  lg: 'size-[175px] md:size-[200px] lg:size-[225px]',
} as const;

const SIZE_SIZES = {
  sm: '96px',
  md: '(max-width: 768px) 128px, 144px',
  lg: '(max-width: 768px) 175px, (max-width: 1024px) 200px, 225px',
} as const;

export function CustomUpload({
  currentImageUrl,
  altText,
  onUploadComplete,
  size = 'lg',
}: CustomUploadProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [fileSizeError, setFileSizeError] = useState(false);

  const { startUpload, isUploading: isUploadingThing } = useUploadThing(
    'profilePicture',
    {
      onClientUploadComplete: (res) => {
        setIsUploading(false);
        // setFiles([]);
        setFileSizeError(false);
        // Revalidate the user profile data
        // await revalidateUserProfile();
        if (res && res.length > 0) {
          // We report back with the new URL. That's it. Our job is done.
          onUploadComplete(res[0].ufsUrl);
        }
        // Refresh the current route
      },
      onUploadError: (error: Error) => {
        setIsUploading(false);
        if (error.message === 'Invalid config: FileSizeMismatch')
          setFileSizeError(true);
        // setFileSizeError(false);
      },
      onUploadBegin: () => {
        setIsUploading(true);
      },
    },
  );

  const fileTypes = ['image/jpeg', 'image/png', 'image/gif'];
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      setFiles(acceptedFiles);
      startUpload(acceptedFiles);
    },
    [startUpload],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: generateClientDropzoneAccept(fileTypes),
  });
  const displayImageUrl =
    currentImageUrl ||
    'https://i.pinimg.com/originals/25/ee/de/25eedef494e9b4ce02b14990c9b5db2d.jpg';

  const frameClass = SIZE_CLASS[size];

  return (
    <>
      <div className="relative flex justify-center">
        <div
          {...getRootProps()}
          className={`border-border-strong relative flex ${frameClass} cursor-pointer place-items-center justify-center overflow-hidden rounded-full border object-cover transition-opacity`}
        >
          <Image
            src={displayImageUrl}
            alt={altText}
            fill={true}
            priority
            sizes={SIZE_SIZES[size]}
            className={`object-cover ${
              isDragActive || isUploading
                ? 'opacity-20'
                : 'opacity-100 hover:opacity-20'
            }`}
          />
          <div
            className={`bg-secondary absolute inset-0 flex items-center justify-center rounded-full opacity-0 transition-opacity hover:opacity-70`}
          >
            <Upload className="text-foreground size-5 self-center transition-opacity" />
          </div>
          <input {...getInputProps()} />
          {isUploading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <RotateLoader
                color="var(--foreground)"
                loading={true}
                size={size === 'sm' ? 8 : 15}
                aria-label="Loading Spinner"
                data-testid="loader"
              />
            </div>
          ) : null}
        </div>
      </div>
      {fileSizeError ? (
        <p className="text-down relative text-center text-sm font-medium">
          File size too big
        </p>
      ) : null}
    </>
  );
}
