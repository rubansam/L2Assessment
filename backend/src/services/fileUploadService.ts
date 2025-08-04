import AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// S3 configuration
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1',
  signatureVersion: 'v4'
});


const bucketName = process.env.S3_BUCKET_NAME || 'projectmanagementmedia';

// s3.listBuckets((err, data) => {
//   if (err) {
//     console.error('Error connecting to S3:', err);
//   } else {
//     console.info('S3 Buckets:', data.Buckets);
//     // Check if the bucket exists
//     const bucketExists = data?.Buckets?.some(bucket => bucket.Name === bucketName);
//     if (!bucketExists) {
//       // If the bucket does not exist, create it
//       s3.createBucket({ Bucket: bucketName }, (err, result) => {
//         if (err) {
//           console.error('Error creating bucket:', err);
//         } else {
//           console.info(`Bucket "${bucketName}" created successfully!`);
//         }
//       });
//     } else {
//       console.info(`Bucket "${bucketName}" already exists.`);
//     }
//   }
// });



// Types
interface UploadResult {
  success: boolean;
  fileUrl: string;
  fileName: string;
  originalName: string;
  size: number;
  mimeType: string;
}

interface DeleteResult {
  success: boolean;
}

interface FileObject {
  Key?: string;
  Size?: number;
  LastModified?: Date;
}

// Upload file to S3
export const uploadFile = async (file: Express.Multer.File, taskId: string): Promise<UploadResult> => {
  try {
    const fileExtension = path.extname(file.originalname);
    const fileName = `${taskId}/${uuidv4()}${fileExtension}`;
    
    const params: AWS.S3.PutObjectRequest = {
      Bucket: bucketName,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype,
      Metadata: {
        originalName: file.originalname,
        taskId: taskId,
        uploadedAt: new Date().toISOString()
      }
    };

    const result = await s3.upload(params).promise();
    
    // Save attachment metadata to database
    const attachment = await prisma.attachment.create({
      data: {
        filename: fileName,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        path: result.Location,
        taskId: taskId
      }
    });
    
    return {
      success: true,
      fileUrl: result.Location,
      fileName: fileName,
      originalName: file.originalname,
      size: file.size,
      mimeType: file.mimetype
    };
  } catch (error) {
    console.error('File upload error:', error);
    throw new Error('Failed to upload file');
  }
};

// Delete file from S3
export const deleteFile = async (fileName: string): Promise<DeleteResult> => {
  try {
    const params: AWS.S3.DeleteObjectRequest = {
      Bucket: bucketName,
      Key: fileName
    };

    await s3.deleteObject(params).promise();
    
    // Remove attachment from database
    await prisma.attachment.deleteMany({
      where: { filename: fileName }
    });
    
    return { success: true };
  } catch (error) {
    console.error('File deletion error:', error);
    throw new Error('Failed to delete file');
  }
};

// Get signed URL for file download
export const getFileUrl = async (fileName: string): Promise<string> => {
  try {
    const params = {
      Bucket: bucketName,
      Key: fileName,
      Expires: 3600 // URL expires in 1 hour
    };

    return s3.getSignedUrl('getObject', params);
  } catch (error) {
    console.error('Get file URL error:', error);
    throw new Error('Failed to get file URL');
  }
};

// List files for a specific task
export const listTaskFiles = async (taskId: string): Promise<FileObject[]> => {
  try {
    const params: AWS.S3.ListObjectsV2Request = {
      Bucket: bucketName,
      Prefix: `${taskId}/`
    };

    const result = await s3.listObjectsV2(params).promise();
    return result.Contents || [];
  } catch (error) {
    console.error('List files error:', error);
    throw new Error('Failed to list files');
  }
};

// Get file info
export const getFileInfo = async (fileName: string): Promise<AWS.S3.HeadObjectOutput> => {
  try {
    const params: AWS.S3.HeadObjectRequest = {
      Bucket: bucketName,
      Key: fileName
    };

    return await s3.headObject(params).promise();
  } catch (error) {
    console.error('Get file info error:', error);
    throw new Error('Failed to get file info');
  }
}; 