import mongoose , { isValidObjectId } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Subscription } from "../models/subscription.models.js"
import { User } from "../models/user.models.js"

const toggleSubscription = asyncHandler(async (req , res) => {

    const { channelId } = req.params

    if (!isValidObjectId(channelId)) {
        throw new ApiError(400 , "Invalid channelId");
    }

    if (channelId === req.user?._id.toString()) {
        throw new ApiError(400 , "you can't subscribe to your own channel");
    }

    const channelExists = await User.exists({ _id : channelId }) ;

    if (!channelExists) {
        throw new ApiError(404 , "channel not found");
    }

    // find weather the user has subscribed to the channel or not 
    const isSubscribed = await Subscription.findOne({
        subscriber : req.user?._id ,
        channel : channelId ,
    });

    // if the user has subscribed then we will have the document which we need to delete
    if (isSubscribed) {
        await Subscription.findByIdAndDelete(isSubscribed._id);

        return res
            .status(200)
            .json(
                new ApiResponse(
                    200 ,
                    { subscribed : false } ,
                    "unsubscribed successfully"
                )
            );
    }
    // if no document found means , the user did not subscribed the channel 
    // create the document
    await Subscription.create({
        subscriber : req.user?._id ,
        channel : channelId ,
    });

    return res
        .status(200)
        .json(
            new ApiResponse(
                200 ,
                { subscribed : true } ,
                "subscribed successfully"
            )
        );
})

// controller to return subscriber list of a channel
const getUserChannelSubscribers = asyncHandler(async (req , res) => {

    let { channelId } = req.params;

    if (!isValidObjectId(channelId)) {
        throw new ApiError(400 , "Invalid channelId");
    }

    channelId = new mongoose.Types.ObjectId(channelId);

    const subscribers = await Subscription.aggregate([
        // gets all the subscription documnet in the channel is the chennel id we are matching 

        {
            $match : {
                channel : channelId ,
            },
        },
        {
            // the documents which we got above have user 
            // from user , fetch all the users and put them in subscriber array
            $lookup : {
                from : "users",
                localField : "subscriber",
                foreignField : "_id",
                as : "subscriber",
                pipeline : [
                    // say our channel under consideration - it has three subscribers
                    // the following lookup is find subscribers of the above three subscibers
                    {
                        $lookup : {
                            from : "subscriptions",
                            localField : "_id",
                            foreignField : "channel",
                            as : "subscribedToSubscriber",
                        },
                    },
                    {
                        // do the channel under consideration has subscribed to his channel 
                        $addFields : {
                            subscribedToSubscriber : {
                                $cond : {
                                    if : {
                                        $in : [
                                            channelId ,
                                            "$subscribedToSubscriber.subscriber" ,
                                        ],
                                    },
                                    then : true ,
                                    else : false ,
                                },
                            },
                            subscribersCount : {
                                $size : "$subscribedToSubscriber" ,
                            },
                        },
                    },
                ],
            },
        },
        {
            $unwind : "$subscriber" ,
        },
        {
            $project : {
                _id : 0 ,
                subscriber : {
                    _id : 1 ,
                    username : 1 ,
                    fullname : 1 ,
                    avatar : 1 ,
                    subscribedToSubscriber : 1 ,
                    subscribersCount : 1 ,
                },
            },
        },
    ]);

    return res
        .status(200)
        .json(
            new ApiResponse(
                200 ,
                subscribers ,
                "subscribers fetched successfully"
            )
        );
})

//this controller returns the list of channels to which the user has 
// subscribed and also for channel , also fetch its latest published videos

const getSubscribedChannels = asyncHandler(async (req , res) => {

    const { subscriberId } = req.params;

    if (!isValidObjectId(subscriberId)) {
        throw new ApiError(400 , "Invalid subscriberId");
    }

    // suppose we want to find which chnnels alice has subscribed to 
    // alice has subscribed to 3 channels - bob , charlie , david
    const subscribedChannels = await Subscription.aggregate([
        {
            // stage 1 : find the channels the user has subscribed to
            $match : {
                subscriber : new mongoose.Types.ObjectId(subscriberId) ,
            },
        },
        {
            // fetch user documents from user model  of david,  charlie and bob
            $lookup : {
                from : "users",
                localField : "channel",
                foreignField : "_id",
                as : "subscribedChannel",
                pipeline : [
                    {
                        // before putting bob , charlie and bob in inside "subscribedChannel"
                        // to do another lookup , 

                        // find all uploaded videos of the channel
                        $lookup : {
                            from : "videos",
                            localField : "_id",
                            foreignField : "owner",
                            as : "videos",
                            pipeline : [
                                // we only take the published videos , and arrabhe them in descending order 
                                // newest first - and we need only one video
                                { $match : { isPublished : true } } ,
                                { $sort : { createdAt : -1 , _id: -1 } },
                                { $limit : 1}
                            ]
                        },
                    },
                    {
                        // extract the first and the only  video 
                        $addFields : {
                            latestVideo : {
                                $first : "$videos" ,
                            },
                        },
                    },
                ],
            },
        },
        {
            // $unwind converts the array element into an individual document.
            $unwind : "$subscribedChannel" ,
        },
        {
            $project : {
                _id : 0 ,
                subscribedChannel : {
                    // channel information
                    _id : 1 ,
                    username : 1 ,
                    fullname : 1 ,
                    avatar : 1 ,
                    // information of latest video
                    latestVideo : {
                        _id : 1 ,
                        "thumbnail.url" : 1 ,
                        owner : 1 ,
                        title : 1 ,
                        description : 1 ,
                        duration : 1 ,
                        createdAt : 1 ,
                        views : 1
                    },
                },
            },
        },
    ]);

    return res
        .status(200)
        .json(
            new ApiResponse(
                200 ,
                subscribedChannels ,
                "subscribed channels fetched successfully"
            )
        );
}) ;

/*
the final output of aggregation looks like this 

[
    {
        subscribedChannel: {
            _id: "Bob_ID",
            username: "bob",
            fullname: "Bob Smith",
            avatar: "bob-avatar.jpg",

            latestVideo: {
                _id: "video3_ID",
                thumbnail: {
                    url: "video3-thumbnail.jpg"
                },
                owner: "Bob_ID",
                title: "Advanced React",
                description: "Learn advanced React concepts",
                duration: 1200,
                createdAt: "2026-12-20",
                views: 1500
            }
        }
    },

    {
        subscribedChannel: {
            _id: "Charlie_ID",
            username: "charlie",
            fullname: "Charlie Smith",
            avatar: "charlie-avatar.jpg",

            latestVideo: {
                _id: "video5_ID",
                thumbnail: {
                    url: "video5-thumbnail.jpg"
                },
                owner: "Charlie_ID",
                title: "Learn Node.js",
                description: "Node.js tutorial",
                duration: 900,
                createdAt: "2026-12-22",
                views: 2000
            }
        }
    }
]
*/

export { toggleSubscription , getSubscribedChannels , getUserChannelSubscribers } ;
