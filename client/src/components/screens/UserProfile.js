import React, { useEffect, useState, useContext } from "react";
import { UserContext } from "../../App";
import { Link, useParams } from "react-router-dom";

const UserProfile = () => {
  const [userProfile, setProfile] = useState(null);
  const { state, dispatch } = useContext(UserContext);
  const { userid } = useParams();
  const [showFollow, setShowFollow] = useState(
    state && Array.isArray(state.following) ? !state.following.includes(userid) : true
  );

  useEffect(() => {
    fetch(`/user/${userid}`, {
      headers: {
        Authorization: "Bearer " + localStorage.getItem("jwt"),
      },
    })
      .then((res) => res.json())
      .then((result) => {
        setProfile(result);
      });
  }, [userid]);

  const followUser = () => {
    fetch("/follow", {
      method: "put",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + localStorage.getItem("jwt"),
      },
      body: JSON.stringify({ followId: userid }),
    })
      .then((res) => res.json())
      .then((data) => {
        dispatch({
          type: "UPDATE",
          payload: { following: data.following, followers: data.followers },
        });
        localStorage.setItem("user", JSON.stringify(data));
        setProfile((prevState) => ({
          ...prevState,
          user: {
            ...prevState.user,
            followers: [...prevState.user.followers, data._id],
          },
        }));
        setShowFollow(false);
      });
  };

  const unfollowUser = () => {
    fetch("/unfollow", {
      method: "put",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + localStorage.getItem("jwt"),
      },
      body: JSON.stringify({ unfollowId: userid }),
    })
      .then((res) => res.json())
      .then((data) => {
        dispatch({
          type: "UPDATE",
          payload: { following: data.following, followers: data.followers },
        });
        localStorage.setItem("user", JSON.stringify(data));
        setProfile((prevState) => ({
          ...prevState,
          user: {
            ...prevState.user,
            followers: prevState.user.followers.filter((item) => item !== data._id),
          },
        }));
        setShowFollow(true);
      });
  };

  if (!userProfile) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-36 animate-pulse rounded-2xl bg-stone-200" />
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 animate-pulse rounded-2xl bg-stone-200" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-surface mb-10 flex flex-col items-center gap-6 p-6 sm:flex-row sm:p-8">
        {userProfile.user.pic ? (
          <img
            src={userProfile.user.pic}
            alt={userProfile.user.name}
            className="h-24 w-24 rounded-full object-cover ring-4 ring-brand-50"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-amber-500 text-2xl font-bold text-white">
            {(userProfile.user.name || "U").slice(0, 1).toUpperCase()}
          </div>
        )}

        <div className="flex-1 text-center sm:text-left">
          <h1 className="font-display text-2xl font-bold text-stone-900">
            {userProfile.user.name}
          </h1>
          <p className="mt-0.5 text-sm text-stone-500">{userProfile.user.email}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-6 text-sm sm:justify-start">
            <div>
              <span className="font-bold text-stone-900">{userProfile.posts.length}</span>{" "}
              <span className="text-stone-500">posts</span>
            </div>
            <div>
              <span className="font-bold text-stone-900">{userProfile.user.followers.length}</span>{" "}
              <span className="text-stone-500">followers</span>
            </div>
            <div>
              <span className="font-bold text-stone-900">{userProfile.user.following.length}</span>{" "}
              <span className="text-stone-500">following</span>
            </div>
          </div>
        </div>

        {showFollow ? (
          <button type="button" onClick={followUser} className="btn-primary">
            Follow
          </button>
        ) : (
          <button type="button" onClick={unfollowUser} className="btn-secondary">
            Unfollow
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {userProfile.posts.map((item) => (
          <Link
            key={item._id}
            to={`/productdescription/${item._id}`}
            className="group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-soft"
          >
            <img
              src={item.photo}
              alt={item.title}
              className="h-52 w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        ))}
      </div>
    </section>
  );
};

export default UserProfile;
