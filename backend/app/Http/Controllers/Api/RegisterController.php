<?php

namespace App\Http\Controllers\Api;

use App\Helpers\LogActivity;
use App\Models\User;
use App\Traits\UploadAble;
use Illuminate\Http\Request;
use App\Http\Requests\user\UserRequest;
use App\Http\Controllers\Api\BaseController as BaseController;
use JWTAuth;
use Tymon\JWTAuth\Exceptions\JWTException;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Support\Facades\Validator;


class RegisterController extends BaseController
{
    use UploadAble;

    public function register(UserRequest $request)
    {

        try {
            $validatedData = $request->validated();
        } catch (\Illuminate\Validation\ValidationException $e) {
            return $this->sendError('Validation Error.', $e->errors());
        }
        $valid = $validatedData;
        $valid['password'] = bcrypt($valid['password']);
        $user = new User();
        $user->fill($valid);
        if ($request->file('image')) {
            $filename = $this->uploadOne($request->image, 500, 500, config('imagepath.user'));
            $user->image = $filename;
        }
        $user->save();
        return $this->sendResponse($user, 'User registered successfully.');
    }


//    public function login(Request $request)
//    {
//        $request->validate([
//            'email' => 'required|string|email',
//            'password' => 'required|string',
//        ]);
//
//        if (Auth::attempt(['email' => $request->email, 'password' => $request->password])) {
//            $user = Auth::user();
//            $success['token'] =  $user->createToken('MyApp')->plainTextToken;
//            $success['name'] =  $user->name;
//
//            return $this->sendResponse($success, 'User login successfully.');
//        } else {
//            return $this->sendError('Unauthorised.', ['error' => 'Unauthorised']);
//        }
//    }

//    public function login(Request $request)
//    {
//        $request->validate([
//            'email' => 'required|string|email',
//            'password' => 'required|string',
//        ]);
//        $credentials = $request->only('email', 'password');
//        $token = Auth::guard('api')->attempt($credentials);
//
//        if (!$token) {
//            return response()->json([
//                'message' => 'Unauthorized',
//            ], 401);
//        }
//
//        $user = Auth::user();
//        return response()->json([
//            'user' => $user,
//            'authorization' => [
//                'token' => $token,
//                'type' => 'bearer',
//            ]
//        ]);
//    }

    public function loginOLD(Request $request)
    {
        $credentials = $request->only('email', 'password');

        //valid credential
        $validator = Validator::make($credentials, [
            'email' => 'required|email',
            'password' => 'required|string|min:6|max:50'
        ]);

        //Send failed response if request is not valid
        if ($validator->fails()) {
            return response()->json(['error' => $validator->messages()], 200);
        }

        //Request is validated
        //Crean token
        try {
            if (! $token = JWTAuth::attempt($credentials)) {
                LogActivity::addToLog('login failed!');
                return response()->json([
                    'success' => false,
                    'message' => 'Login credentials are invalid.',
                ], 400);
            }
        } catch (JWTException $e) {
            return $credentials;
            return response()->json([
                'success' => false,
                'message' => 'Could not create token.',
            ], 500);
        }
        LogActivity::addToLog('login Successful!');
        //Token created, return with success response and jwt token
        return response()->json([
            'success' => true,
            'token' => $token,
        ]);
    }

public function login(Request $request)
    {
        // Step 1: Validate input
        $validator = Validator::make($request->all(), [
            'email' => [
                'required',
                'string',
                'max:100',
            ],
            'password' => [
                'required',
                'string',
                'min:8',
                'max:50',
                // 'regex:/[a-z]/',      // at least one lowercase
                // 'regex:/[A-Z]/',      // at least one uppercase
                // 'regex:/[0-9]/',      // at least one digit
                // 'regex:/[@$!%*#?&]/'  // at least one special character
            ]
        ], [
            'password.regex' => 'Password must contain uppercase, lowercase, digit, and special character.'
        ]);

        if ($validator->fails()) {
            return \App\Support\ApiError::validation(
                new \Illuminate\Validation\ValidationException($validator)
            );
        }

        $input = $request->only('email', 'password');

        // Step 2: Find user by email or username
        $user = \App\Models\User::where(function ($query) use ($input) {
            $query->where('email', $input['email'])
                  ->orWhere('username', $input['email']); // using "email" input for both email and username
        })->first();

        // Step 3: Attempt the password BEFORE revealing account state, so a
        // wrong email and a wrong password are indistinguishable (no user
        // enumeration) and a disabled account is never reported as a bad
        // password.
        $loginField = filter_var($input['email'], FILTER_VALIDATE_EMAIL) ? 'email' : 'username';
        $credentials = [$loginField => $input['email'], 'password' => $input['password']];

        try {
            $token = $user ? JWTAuth::attempt($credentials) : null;
        } catch (JWTException $e) {
            return \App\Support\ApiError::from(
                $e,
                'TOKEN_CREATION_FAILED',
                'Sign-in is temporarily unavailable. Please try again shortly.',
                503
            );
        }

        if (! $token) {
            LogActivity::addToLog('Login failed: Wrong credentials.');
            return \App\Support\ApiError::make(
                \App\Support\ApiError::INVALID_CREDENTIALS,
                'Email or password is incorrect.',
                401
            );
        }

        // Step 4: Password is correct — now the account state can be disclosed.
        if ($user->status != 1) {
            return \App\Support\ApiError::make(
                \App\Support\ApiError::ACCOUNT_INACTIVE,
                'Your account is not active. Please contact your administrator.',
                403
            );
        }

        if ($user->isBanned == 1) {
            return \App\Support\ApiError::make(
                'ACCOUNT_BANNED',
                'Your account has been suspended. Please contact your administrator.',
                403
            );
        }

        // Mobile app access is granted from the HR "Add User" page.
        if ($user->mobileAppAccess !== null && (int) $user->mobileAppAccess === 0) {
            return \App\Support\ApiError::make(
                'MOBILE_ACCESS_DISABLED',
                'Mobile app access is disabled for this account. Please use the web app or contact your administrator.',
                403
            );
        }

        LogActivity::addToLog('Login successful for ' . $user->email, $user->id);

        $ttlMinutes = (int) config('jwt.ttl', 1440);

        return response()->json([
            'success' => true,
            'message' => 'Login successful',
            'token' => $token,
            'token_type' => 'bearer',
            'expires_in' => $ttlMinutes * 60,
            // 'user' => [
            //     'id' => $user->id,
            //     'name' => $user->name,
            //     'username' => $user->username,
            //     'email' => $user->email,
            // ]
        ]);
    }
    public function update(UserRequest $request, $id)
    {
        try {
            $validatedData = $request->validated();
        } catch (\Illuminate\Validation\ValidationException $e) {
            return $this->sendError('Validation Error.', $e->errors());
        }
        $user = User::find($id);



        if (!$user) {
            return $this->sendError('User not found.');
        }
        $user->update($validatedData);
        if ($request->hasFile('image')) {
            $filename = $this->uploadOne($request->image, 500, 500, config('imagepath.user'));
            $this->deleteOne(config('imagepath.user'), $user->image);
            $user->update(['image' => $filename]);
        }
        if ($request->filled('password')) {
            $user->password = bcrypt($request->input('password'));
            $user->save();
        }
        return $this->sendResponse($user, 'User updated successfully.');
    }


    public function refresh(Request $request)
    {
        try {
            $token = JWTAuth::getToken();
            if (! $token) {
                return response()->json([
                    'success' => false,
                    'message' => 'Token not provided.',
                ], 401);
            }

            $newToken = JWTAuth::refresh($token);
            $ttlMinutes = (int) config('jwt.ttl', 1440);

            return response()->json([
                'success' => true,
                'token' => $newToken,
                'token_type' => 'bearer',
                'expires_in' => $ttlMinutes * 60,
            ]);
        } catch (JWTException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Could not refresh token.',
            ], 401);
        }
    }

    public function logout(Request $request)
    {
        //valid credential
        $validator = Validator::make($request->only('token'), [
            'token' => 'required'
        ]);

        //Send failed response if request is not valid
        if ($validator->fails()) {
            return response()->json(['error' => $validator->messages()], 200);
        }
        //Request is validated, do logout
        try {
            $userId = auth()->id();
            JWTAuth::invalidate($request->token);
            LogActivity::addToLog('Logout Successful!', $userId);
            return response()->json([
                'success' => true,
                'message' => 'User has been logged out'
            ]);
        } catch (JWTException $exception) {
            return response()->json([
                'success' => false,
                'message' => 'Sorry, user cannot be logged out'
            ], Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }




//    public function logout()
//    {
//        auth('api')->logout();
//        return response()->json([
//            'message' => 'Successfully logged out'
//        ]);
//    }
//
//    public function refresh()
//    {
//        return $this->respondWithToken(auth('api')->refresh());
//    }
//
//    protected function respondWithToken($token)
//    {
//        return response()->json([
//            'access_token' => $token,
//            'token_type' => 'bearer',
//            'expires_in' => config('jwt.ttl') * 60
//        ]);
//    }

}
