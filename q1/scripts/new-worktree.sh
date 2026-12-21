#!/bin/zsh
# usage: q1/scripts/new-worktree.sh <name>  -> ~/DevFoundy-jan-mar/wt/<name> on branch q1/<name> (shares node_modules + .venv via symlink)
set -e
NAME=$1; REPO=~/DevFoundy-jan-mar/Devfoundy-content-formula; WT=~/DevFoundy-jan-mar/wt/$NAME
mkdir -p ~/DevFoundy-jan-mar/wt
cd $REPO && git worktree add -q -B q1/$NAME $WT feat/q1-2027
ln -sfn $REPO/node_modules $WT/node_modules; ln -sfn $REPO/.venv $WT/.venv
echo $WT
