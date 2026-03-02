const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { authenticateToken } = require('./auth');

// 服务器基础URL配置
const SERVER_BASE_URL = process.env.SERVER_BASE_URL || 'http://localhost:3000';
const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');

const UPLOAD_FOLDER_MAP = {
    product: 'products',
    avatar: 'avatars',
    merchant: 'merchants',
    general: 'general'
};

function resolveUploadFolder(uploadType) {
    return UPLOAD_FOLDER_MAP[uploadType] || 'general';
}

function resolveUploadFolderFromUrl(url) {
    if (url.includes('/uploads/products/')) return 'products';
    if (url.includes('/uploads/avatars/')) return 'avatars';
    if (url.includes('/uploads/merchants/')) return 'merchants';
    return 'general';
}

// 获取完整图片URL的辅助函数
function getFullImageUrl(relativePath) {
    return `${SERVER_BASE_URL}${relativePath}`;
}

// 配置multer存储
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // 根据文件类型确定存储目录
        const uploadFolder = resolveUploadFolder(req.uploadType);
        const uploadPath = path.join(UPLOAD_ROOT, uploadFolder);

        fs.mkdir(uploadPath, { recursive: true }, (err) => {
            if (err) {
                return cb(err);
            }
            cb(null, uploadPath);
        });
    },
    filename: function (req, file, cb) {
        // 生成唯一文件名：时间戳 + 随机数 + 原始扩展名
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, uniqueSuffix + ext);
    }
});

// 文件过滤函数
const fileFilter = (req, file, cb) => {
    // 只允许图片文件
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('不支持的文件类型，只允许 JPG、PNG、GIF、WebP 格式'), false);
    }
};

// 创建multer实例
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 限制5MB
    }
});

// 上传类型中间件
router.use((req, res, next) => {
    req.uploadType = resolveUploadFolder(req.query.type || 'general');
    next();
});

// ==================== 管理员端 API（需要认证） ====================

// 上传单张图片
router.post('/image', authenticateToken, upload.single('image'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: '请选择要上传的图片'
            });
        }

        // 返回图片URL（完整URL）
        const uploadFolder = resolveUploadFolder(req.uploadType);
        const imageUrl = getFullImageUrl(`/uploads/${uploadFolder}/${req.file.filename}`);

        res.json({
            success: true,
            message: '图片上传成功',
            data: {
                url: imageUrl,
                filename: req.file.filename,
                originalName: req.file.originalname,
                size: req.file.size,
                mimetype: req.file.mimetype
            }
        });
    } catch (error) {
        console.error('图片上传错误:', error);
        res.status(500).json({
            success: false,
            message: '图片上传失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 上传多张图片（商品图片）
router.post('/images', authenticateToken, upload.array('images', 10), (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: '请选择要上传的图片'
            });
        }

        // 返回图片URL数组（完整URL）
        const uploadFolder = resolveUploadFolder(req.uploadType);
        const imageUrls = req.files.map(file => {
            return getFullImageUrl(`/uploads/${uploadFolder}/${file.filename}`);
        });

        res.json({
            success: true,
            message: `成功上传 ${req.files.length} 张图片`,
            data: {
                urls: imageUrls,
                files: req.files.map(file => ({
                    url: getFullImageUrl(`/uploads/${uploadFolder}/${file.filename}`),
                    filename: file.filename,
                    originalName: file.originalname,
                    size: file.size,
                    mimetype: file.mimetype
                }))
            }
        });
    } catch (error) {
        console.error('图片上传错误:', error);
        res.status(500).json({
            success: false,
            message: '图片上传失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 删除图片（通过URL）
router.delete('/image', authenticateToken, async (req, res) => {
    try {
        const { url } = req.body;

        if (!url) {
            return res.status(400).json({
                success: false,
                message: '请提供要删除的图片URL'
            });
        }

        // 解析文件路径
        const filename = path.basename(url);
        const uploadFolder = resolveUploadFolderFromUrl(url);
        const filePath = path.join(UPLOAD_ROOT, uploadFolder, filename);

        // 检查文件是否存在并异步删除
        try {
            await fsp.access(filePath, fs.constants.F_OK);
            await fsp.unlink(filePath);
            return res.json({
                success: true,
                message: '图片删除成功'
            });
        } catch (error) {
            if (error.code === 'ENOENT') {
                return res.status(404).json({
                    success: false,
                    message: '图片文件不存在'
                });
            }
            throw error;
        }
    } catch (error) {
        console.error('图片删除错误:', error);
        res.status(500).json({
            success: false,
            message: '图片删除失败',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// 错误处理中间件（处理multer错误）
router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: '文件大小超出限制，最大允许5MB'
            });
        }
        return res.status(400).json({
            success: false,
            message: '文件上传错误: ' + err.message
        });
    } else if (err) {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }
    next();
});

module.exports = router;
