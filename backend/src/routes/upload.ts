import express from 'express';
import multer from 'multer';
import { uploadFile, deleteFile, getFileUrl, listTaskFiles } from '../services/fileUploadService';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

// Upload file for a task
router.post('/task/:taskId', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No file provided' 
      });
    }

    const { taskId } = req.params;
    const result = await uploadFile(req.file, taskId);
    return res.json({
      success: true,
      data: result,
      message: 'File uploaded successfully'
    });
  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to upload file'
    });
  }
});

// Get file URL
router.get('/file/:fileName', authenticateToken, async (req, res) => {
  try {
    const { fileName } = req.params;
    const fileUrl = await getFileUrl(fileName);
    
    return res.json({
      success: true,
      data: { fileUrl }
    });
  } catch (error) {
    console.error('Get file URL error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to get file URL'
    });
  }
});

// Delete file
router.delete('/file/:fileName', authenticateToken, async (req, res) => {
  try {
    const { fileName } = req.params;
    await deleteFile(fileName);
    
    return res.json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    console.error('Delete file error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete file'
    });
  }
});

// List files for a task
router.get('/task/:taskId/files', authenticateToken, async (req, res) => {
  try {
    const { taskId } = req.params;
    const files = await listTaskFiles(taskId);
    
    return res.json({
      success: true,
      data: files
    });
  } catch (error) {
    console.error('List files error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to list files'
    });
  }
});

export default router; 