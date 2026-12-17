<?php

use App\Models\UserActivity;

function addUserActivity($module, $actionMessage, $details = null)
{
    UserActivity::create([
        'user_id'       => auth()->id(),
        'module_name'   => $module . ': ' . $actionMessage,   // FULL MESSAGE INSIDE module_name
        'message'       => $actionMessage,                    // Short action
        'module_details'=> $details ? json_encode($details) : null,   // Full JSON old/new
    ]);
}
