import multer from "multer";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const TEMP_DIR = "./public/temp";

// the folder is empty in git, so make sure it exists
fs.mkdirSync(TEMP_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, TEMP_DIR);
  },
  filename: function (req, file, cb) {
    // unique name so two users uploading "video.mp4" never overwrite each other
    const unique = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});


const fileFilter = (req , file , cb) =>{

  const allowedimgtypes = ["image/jpeg" , "image/png" , "image/webp"] ;
  const allowedvidtypes = ["video/mp4" , "video/webm" , "video/quicktime"] ;


  if(file.fieldname == "videoFile"){

    if(allowedvidtypes.includes(file.mimetype)){
      cb(null , true) ;
    }else{
       throw new ApiError(401, "Invalid video format. Only MP4, WebM, and MOV are allowed.");
    }

  }else if(["avatar" ,"coverImage" , "thumbnail"].includes(file.fieldname)){

    if(allowedimgtypes.includes(file.mimetype)){
      cb(null, true) ;
    }
    else {
      throw new ApiError(401, "Invalid image format. Only JPEG, PNG, and WebP are allowed.");
    }
  } else {
    throw new ApiError(401, `Unexpected file field: ${file.fieldname}`);
  }

} ;

export const upload = multer({
  storage,
  fileFilter ,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB (Cloudinary free plan limit)
});
