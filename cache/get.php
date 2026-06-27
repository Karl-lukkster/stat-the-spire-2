<?php
$input = json_decode(file_get_contents('php://input'), true);
$id = preg_replace('/[^A-Za-z0-9\-]/', '', $input["id"]);
echo file_get_contents(($id).".json");
?>