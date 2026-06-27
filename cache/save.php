<?php
$input = json_decode(file_get_contents('php://input'), true);
$str = preg_replace('/[^A-Za-z0-9\-]/', '', $input['id']);
file_put_contents(($str).".json",$input['state']);
?>