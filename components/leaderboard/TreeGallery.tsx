'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Binary, GitFork } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SkeletonCard } from '@/components/ui/SkeletonCard';

export interface CommunityTreeItem {
  id: string;
  title: string;
  authorName: string;
  treeType: 'BST' | 'AST' | 'BINARY';
  expressionOrValues: string;
  nodeCount: number;
  height: number;
  createdAt: string;
  isYou?: boolean;
}

export interface TreeGalleryProps {
  trees: CommunityTreeItem[];
  onSelectTree?: (tree: CommunityTreeItem) => void;
  isLoading?: boolean;
}

export function TreeGallery({ trees, onSelectTree, isLoading = false }: TreeGalleryProps) {
  const [typeFilter, setTypeFilter] = useState<'ALL' | CommunityTreeItem['treeType']>('ALL');

  const visibleTrees =
    typeFilter === 'ALL' ? trees : trees.filter((item) => item.treeType === typeFilter);

  return (
    <section aria-label="Community tree gallery" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <GitFork className="h-5 w-5 text-accent-indigo" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-primary">Community Tree Gallery</h2>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter community trees">
          {(['ALL', 'BST', 'AST', 'BINARY'] as const).map((type) => (
            <Button
              key={type}
              size="sm"
              variant={typeFilter === type ? 'primary' : 'surface'}
              onClick={() => setTypeFilter(type)}
            >
              {type === 'ALL' ? 'All Trees' : type}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard variant="card" />
          <SkeletonCard variant="card" />
          <SkeletonCard variant="card" />
        </div>
      ) : visibleTrees.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-ink bg-surface-muted p-6 text-center">
          <p className="font-sans text-sm font-semibold text-secondary">
            No saved trees in this category yet. Build a tree in the Binary Tree or BST lab and save it!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleTrees.map((tree) => {
            const href =
              tree.treeType === 'BST'
                ? `/case-studies/bst?preset=${encodeURIComponent(tree.id)}`
                : `/case-studies/binary-tree?preset=${encodeURIComponent(tree.id)}`;

            return (
              <article
                key={tree.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-ink bg-surface p-4 shadow-brutal-md"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Badge
                      variant={
                        tree.treeType === 'BST'
                          ? 'mint'
                          : tree.treeType === 'AST'
                            ? 'lavender'
                            : 'sky'
                      }
                      icon={<Binary className="h-3 w-3" aria-hidden="true" />}
                    >
                      {tree.treeType}
                    </Badge>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs text-secondary">by {tree.authorName}</span>
                      {tree.isYou && <Badge variant="yellow">You</Badge>}
                    </div>
                  </div>

                  <h3 className="font-subheading text-base font-bold text-primary">{tree.title}</h3>

                  <p className="truncate rounded-xl border-2 border-ink bg-surface-muted px-3 py-2 font-mono text-xs font-semibold text-primary">
                    {tree.expressionOrValues}
                  </p>

                  <div className="flex items-center gap-3 font-mono text-xs text-secondary">
                    <span>Nodes: {tree.nodeCount}</span>
                    <span>•</span>
                    <span>Height: {tree.height}</span>
                  </div>
                </div>

                <div className="flex items-center justify-end border-t border-ink/15 pt-3">
                  {onSelectTree ? (
                    <Button
                      size="sm"
                      variant="yellow"
                      onClick={() => onSelectTree(tree)}
                      rightIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Inspect Tree
                    </Button>
                  ) : (
                    <Link href={href}>
                      <Button
                        size="sm"
                        variant="yellow"
                        rightIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Open in Lab
                      </Button>
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}