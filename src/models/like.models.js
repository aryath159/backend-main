import mongoose , {Schema} from "mongoose";

const likeSchema = new Schema({
    video:{
        type: Schema.Types.ObjectId ,
        ref :"Video"
    },
    comment:{
        type: Schema.Types.ObjectId ,
        ref :"Comment"
    },
    tweet:{
        type: Schema.Types.ObjectId ,
        ref :"Tweet"
    },
    likedBy:{
        type: Schema.Types.ObjectId ,
        ref :"User",
        required :true 
    },

},{timestamps : true})


// exactly one out of theree should ne provided 

likeSchema.pre("validate" , function(){

    const target = [this.video , this.comment , this.tweet].filter(Boolean) ;

    if(target.length !== 1){
        this.invalidate(
            "video",
            "either their is no target or their are more than 1 target"
        )
    }

    // next() ;

    
})

// avoiding duplicate likes 

likeSchema.index(
    {video : 1 , likedBy : 1} , 
    { 
        unique:true , 
        partialFilterExpression : {
            video : { $type: "objectId"}
        }
}) ;

likeSchema.index({comment : 1 , likedBy : 1} , { 
    unique:true , 
    partialFilterExpression : {
        comment : { $type: "objectId"}
    }
}) ;

likeSchema.index({tweet : 1 , likedBy : 1} , { 
    unique:true , 
    partialFilterExpression : {
        tweet : { $type: "objectId"}
    }
}) ;





export const Like = mongoose.model("Like" , likeSchema) ;