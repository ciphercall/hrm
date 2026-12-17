import React from "react";
import defaultVector from "../../../assets/images/avatar/no-image.svg";
import dayjs from "dayjs";

const NoticeImage = ({ imageUrl }) => {
  const handleImageError = (e) => {
    // Set the src to the default vector image URL
    e.target.src = defaultVector;
  };

  return (
    <div className="inline-flex items-center">
      <img
        src={imageUrl}
        className="w-[100px] h-[100px] rounded-full object-cover mb-4 mx-4"
        alt="Notice"
        onError={handleImageError}
      />
    </div>
  );
};
export const KeyValuePair = ({ name, value }) => {
  return (
    <div className="grid grid-cols-2 px-4 py-2">
      <div className="font-bold">{name}</div>
      <div className="">{value}</div>
    </div>
  );
};

const NoticeDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }
  return (
    <div className="text-left">
      <NoticeImage imageUrl={details?.image} />
      <KeyValuePair value={details?.nTitle} name="Notice Title" />
      <KeyValuePair value={details?.nType} name="Notice Type" />
      <KeyValuePair
        value={dayjs(details?.postDate).format("MMMM D, YYYY")}
        name="Post Date"
      />
      <KeyValuePair
        value={dayjs(details?.endDate).format("MMMM D, YYYY")}
        name="End Date"
      />
      <KeyValuePair value={details?.content} name="Content" />
      <KeyValuePair value={details?.crBy} name="Created By" />
      <KeyValuePair value={details?.status} name="Status" />
    </div>
  );
};

export default NoticeDetails;
